package br.pucminas.eduka.backend.integracao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;

import br.pucminas.eduka.backend.dto.comum.Ordenacao;
import br.pucminas.eduka.backend.dto.comum.Paginacao;
import br.pucminas.eduka.backend.dto.pessoas.AlunoRequest;
import br.pucminas.eduka.backend.dto.pessoas.AlunoResponse;
import br.pucminas.eduka.backend.dto.financeiro.FiltroFinanceiroAlunos;
import br.pucminas.eduka.backend.dto.pessoas.ResponsavelRequest;
import br.pucminas.eduka.backend.exception.pessoas.CpfJaCadastradoException;
import br.pucminas.eduka.backend.exception.pessoas.NumeroMatriculaJaCadastradoException;
import br.pucminas.eduka.backend.service.pessoas.AlunoService;

/** Cadastro e edicao de aluno no Postgres: CPF unico na escola, cadastros simultaneos e busca sem acento. */
class CadastroAlunoBancoRealTest extends BancoRealTest {

    private static final String CPF = "52998224725";
    private static final String OUTRO_CPF = "11144477735";

    @Autowired
    private AlunoService alunoService;

    private UUID escola;

    @BeforeEach
    void entrar() {
        escola = dados.escola();
        entrarComo("SECRETARIA", escola);
    }

    private static AlunoRequest aluno(String nome, String cpf, ResponsavelRequest... responsaveis) {
        return new AlunoRequest(nome, cpf, DadosDeTeste.unico() + "@aluno.com", null, null, DadosDeTeste.unico(), null,
                List.of(responsaveis));
    }

    @Test
    void cpfDeOutroAlunoDaEscolaERecusadoNoCadastroENaEdicao() {
        alunoService.cadastrar(aluno("Ana", CPF));
        AlunoResponse bruno = alunoService.cadastrar(aluno("Bruno", OUTRO_CPF));

        assertThatThrownBy(() -> alunoService.cadastrar(aluno("Outra Ana", CPF)))
                .isInstanceOf(CpfJaCadastradoException.class)
                .hasMessage("Ja existe aluno com este CPF nesta escola");
        assertThatThrownBy(() -> alunoService.atualizar(bruno.id(), aluno("Bruno", CPF)))
                .isInstanceOf(CpfJaCadastradoException.class);

        // Em outra escola o mesmo CPF e outro cadastro.
        entrarComo("SECRETARIA", dados.escola());
        assertThat(alunoService.cadastrar(aluno("Ana", CPF)).id()).isNotNull();
    }

    private static AlunoRequest comMatricula(String cpf, String matricula) {
        return new AlunoRequest("Aluno", cpf, DadosDeTeste.unico() + "@aluno.com", null, null, matricula, null,
                List.of());
    }

    /** O login por matricula nao diferencia maiuscula: "t4-001" e "T4-001" seriam a mesma. */
    @Test
    void matriculaQueSoMudaAMaiusculaERecusada() {
        AlunoResponse ana = alunoService.cadastrar(comMatricula(CPF, "T4-001"));
        AlunoResponse bruno = alunoService.cadastrar(comMatricula(OUTRO_CPF, "T4-002"));

        assertThatThrownBy(() -> alunoService.cadastrar(comMatricula("39053344705", " t4-001 ")))
                .isInstanceOf(NumeroMatriculaJaCadastradoException.class);
        assertThatThrownBy(() -> alunoService.atualizar(bruno.id(), comMatricula(OUTRO_CPF, "t4-001")))
                .isInstanceOf(NumeroMatriculaJaCadastradoException.class);
        // A propria matricula pode trocar de caixa.
        assertThat(alunoService.atualizar(ana.id(), comMatricula(CPF, "t4-001")).matricula()).isEqualTo("t4-001");
    }

    @Test
    void alunoAntigoComMatriculaRepetidaContinuaEditavel() {
        UUID antigo = dados.alunoComAcesso(escola, "Ana Antiga", CPF).alunoId();
        jdbc.update("UPDATE alunos SET numero_matricula = 'T4-001' WHERE id_aluno = ?", antigo);
        jdbc.update("UPDATE alunos SET numero_matricula = 't4-001' WHERE id_aluno = ?",
                dados.alunoComAcesso(escola, "Bia Antiga", OUTRO_CPF).alunoId());

        assertThat(alunoService.atualizar(antigo, comMatricula(CPF, "T4-001")).nome()).isEqualTo("Aluno");
    }

    @Test
    void responsavelPodeTerOCpfDeUmAluno() {
        alunoService.cadastrar(aluno("Ana", CPF));

        AlunoResponse filho = alunoService.cadastrar(aluno("Bruno", OUTRO_CPF,
                new ResponsavelRequest("Ana", CPF, null, null, "Mãe", true)));

        assertThat(filho.responsaveis()).hasSize(1);
        // E quem ja e responsavel pode virar aluno.
        String cpfDoPai = "39053344705";
        alunoService.cadastrar(aluno("Caio", "15350946056",
                new ResponsavelRequest("Paulo", cpfDoPai, null, null, "Pai", true)));
        assertThat(alunoService.cadastrar(aluno("Paulo", cpfDoPai)).id()).isNotNull();
    }

    /** Cadastros anteriores a regra podem ter CPF repetido: continuam editaveis nos outros campos. */
    @Test
    void alunoAntigoComCpfRepetidoContinuaEditavel() {
        UUID antigo = dados.alunoComAcesso(escola, "Ana Antiga", CPF).alunoId();
        dados.alunoComAcesso(escola, "Ana Repetida", CPF);

        assertThat(alunoService.atualizar(antigo, aluno("Ana Corrigida", CPF)).nome()).isEqualTo("Ana Corrigida");
    }

    /**
     * O insert da pessoa trava a linha da escola pela FK (FOR KEY SHARE) e a
     * conferencia do limite de usuarios trava a mesma linha depois. Se as duas
     * travas forem incompativeis, dois cadastros juntos esperam um pelo outro
     * e o Postgres derruba um deles (40P01).
     */
    @Test
    void cadastrosSimultaneosNaMesmaEscolaNaoSeTravam() throws Exception {
        int sessoes = 6;
        var secretaria = SecurityContextHolder.getContext().getAuthentication();
        CyclicBarrier largada = new CyclicBarrier(sessoes);
        ExecutorService telas = Executors.newFixedThreadPool(sessoes);
        List<Future<AlunoResponse>> cadastros = new ArrayList<>();
        try {
            for (int i = 0; i < sessoes; i++) {
                String cpf = "%011d".formatted(i + 1);
                cadastros.add(telas.submit(() -> {
                    SecurityContextHolder.getContext().setAuthentication(secretaria);
                    try {
                        largada.await(10, TimeUnit.SECONDS);
                        return alunoService.cadastrar(aluno("Aluno " + cpf, cpf));
                    } finally {
                        SecurityContextHolder.clearContext();
                    }
                }));
            }
            for (Future<AlunoResponse> cadastro : cadastros) {
                assertThat(cadastro.get(60, TimeUnit.SECONDS).id()).isNotNull();
            }
        } finally {
            telas.shutdownNow();
        }
        assertThat(alunoService.listar(null)).hasSize(sessoes);
    }

    @Test
    void buscaPeloNomeIgnoraAcentoEMaiuscula() {
        dados.aluno(escola, "Cecília Araújo");
        dados.aluno(escola, "Cecilia Souza");
        dados.aluno(escola, "Bruno");

        assertThat(buscar("cecilia")).containsExactly("Cecília Araújo", "Cecilia Souza");
        assertThat(buscar(" CECÍLIA ")).containsExactly("Cecília Araújo", "Cecilia Souza");
        assertThat(buscar("araujo")).containsExactly("Cecília Araújo");
        assertThat(alunoService.listar("cecilia")).hasSize(2);
    }

    private List<String> buscar(String busca) {
        return alunoService.listarPaginado(busca, null, FiltroFinanceiroAlunos.NENHUM, new Paginacao(0, 10),
                Ordenacao.Alunos.NOME, null).conteudo().stream().map(AlunoResponse::nome).toList();
    }
}
