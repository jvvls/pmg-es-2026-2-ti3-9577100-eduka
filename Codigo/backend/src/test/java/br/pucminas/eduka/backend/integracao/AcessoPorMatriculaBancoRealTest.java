package br.pucminas.eduka.backend.integracao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Locale;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;

import br.pucminas.eduka.backend.dto.acesso.LoginResponse;
import br.pucminas.eduka.backend.exception.acesso.CredenciaisInvalidasException;
import br.pucminas.eduka.backend.exception.escola.EscolaSuspensaException;
import br.pucminas.eduka.backend.security.PiiCryptoService;
import br.pucminas.eduka.backend.service.acesso.AuthService;
import br.pucminas.eduka.backend.service.acesso.RecuperacaoSenhaService;

/**
 * Aluno entra tambem pelo numero de matricula. Ele so e unico dentro da
 * escola e o login nao diz qual e: a senha precisa conferir com uma conta so.
 */
class AcessoPorMatriculaBancoRealTest extends BancoRealTest {

    private static final String CPF = "52998224725";
    private static final String SENHA_A = "senha-do-aluno-a";
    private static final String SENHA_B = "senha-do-aluno-b";

    @Autowired
    private AuthService authService;

    @Autowired
    private RecuperacaoSenhaService recuperacaoSenhaService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private PiiCryptoService pii;

    private final String matricula = "Mat-" + DadosDeTeste.unico();

    /** Aluno com a senha e a matricula dadas; sem e-mail (nem no login), entao entra sem o codigo de verificacao. */
    private UUID aluno(UUID escola, String numeroMatricula, String senha) {
        DadosDeTeste.AlunoComAcesso aluno = dados.alunoComAcesso(escola, "Aluno", CPF);
        jdbc.update("UPDATE alunos SET numero_matricula = ? WHERE id_aluno = ?", numeroMatricula, aluno.alunoId());
        jdbc.update("UPDATE USUARIO SET SENHA_HASH = ?, LOGIN = ? WHERE ID_USUARIO = ?", passwordEncoder.encode(senha),
                "login-" + DadosDeTeste.unico(), aluno.usuarioId());
        return aluno.usuarioId();
    }

    private void darEmail(UUID usuario) {
        jdbc.update("UPDATE PESSOA SET EMAIL = ? WHERE ID_PESSOA = (SELECT PESSOA_ID FROM USUARIO WHERE ID_USUARIO = ?)",
                pii.cifrar(DadosDeTeste.unico() + "@aluno.com"), usuario);
    }

    private void recusado(String identificador, String senha) {
        assertThatThrownBy(() -> authService.login(identificador, senha))
                .isExactlyInstanceOf(CredenciaisInvalidasException.class);
    }

    @Test
    void entraComAMatriculaEComOLoginNaMesmaConta() {
        UUID ana = aluno(dados.escola(), matricula, SENHA_A);
        String login = jdbc.queryForObject("SELECT LOGIN FROM USUARIO WHERE ID_USUARIO = ?", String.class, ana);

        LoginResponse resposta = authService.login(" " + matricula.toUpperCase(Locale.ROOT) + " ", SENHA_A);

        assertThat(resposta.usuarioId()).isEqualTo(ana);
        assertThat(resposta.accessToken()).isNotBlank();
        assertThat(authService.login(login, SENHA_A).usuarioId()).isEqualTo(ana);
        recusado(matricula, "senha-errada");
        recusado("nao-existe-" + matricula, SENHA_A);
    }

    @Test
    void mesmaMatriculaEmDuasEscolasEntraNaContaDaSenha() {
        UUID ana = aluno(dados.escola(), matricula, SENHA_A);
        UUID bia = aluno(dados.escola(), matricula, SENHA_B);

        assertThat(authService.login(matricula, SENHA_A).usuarioId()).isEqualTo(ana);
        assertThat(authService.login(matricula, SENHA_B).usuarioId()).isEqualTo(bia);
        recusado(matricula, "senha-errada");
    }

    @Test
    void senhaQueConfereComDuasContasERecusada() {
        aluno(dados.escola(), matricula, SENHA_A);
        UUID outra = aluno(dados.escola(), matricula, SENHA_A);
        recusado(matricula, SENHA_A);

        // Nem com uma delas inativa: quem digita pode ser o dono da inativa.
        jdbc.update("UPDATE USUARIO SET ATIVO = FALSE WHERE ID_USUARIO = ?", outra);
        recusado(matricula, SENHA_A);
    }

    @Test
    void matriculaEmContasDemaisERecusadaSemEscolherEntreElas() {
        for (int i = 0; i < 4; i++) {
            aluno(dados.escola(), matricula, SENHA_A + i);
        }
        recusado(matricula, SENHA_A + 0);
        recusado(matricula, SENHA_A + 3);
    }

    @Test
    void valemAsMesmasBarreirasDoLoginPorEmail() {
        UUID escola = dados.escola();
        UUID ana = aluno(escola, matricula, SENHA_A);

        darEmail(ana);
        LoginResponse comCodigo = authService.login(matricula, SENHA_A);
        assertThat(comCodigo.verificacao()).isNotNull();
        assertThat(comCodigo.accessToken()).isNull();

        jdbc.update("UPDATE ESCOLA SET ATIVO = FALSE WHERE ID_ESCOLA = ?", escola);
        assertThatThrownBy(() -> authService.login(matricula, SENHA_A)).isInstanceOf(EscolaSuspensaException.class);
        recusado(matricula, "senha-errada");

        jdbc.update("UPDATE ESCOLA SET ATIVO = TRUE WHERE ID_ESCOLA = ?", escola);
        jdbc.update("UPDATE USUARIO SET ATIVO = FALSE WHERE ID_USUARIO = ?", ana);
        recusado(matricula, SENHA_A);
    }

    @Test
    void primeiroAcessoAceitaAMatricula() {
        UUID ana = aluno(dados.escola(), matricula, CPF);
        jdbc.update("UPDATE USUARIO SET SENHA_PROVISORIA = TRUE, "
                + "SENHA_PROVISORIA_EXPIRA_EM = CURRENT_TIMESTAMP + INTERVAL '1 day' WHERE ID_USUARIO = ?", ana);

        LoginResponse provisoria = authService.login(matricula, CPF);
        assertThat(provisoria.accessToken()).isNull();

        assertThat(authService.definirSenhaDefinitiva(matricula, CPF, SENHA_A).usuarioId()).isEqualTo(ana);
        assertThat(authService.login(matricula, SENHA_A).usuarioId()).isEqualTo(ana);
    }

    @Test
    void recuperacaoSoEnviaQuandoAMatriculaEDeUmaContaSo() {
        UUID ana = aluno(dados.escola(), matricula, SENHA_A);
        darEmail(ana);
        var respostaComConta = recuperacaoSenhaService.solicitar(matricula);
        assertThat(codigosDe(ana)).isEqualTo(1);

        jdbc.update("DELETE FROM RECUPERACAO_SENHA WHERE USUARIO_ID = ?", ana);
        UUID bia = aluno(dados.escola(), matricula, SENHA_B);
        darEmail(bia);

        // Duas contas: nao ha senha para dizer qual e, entao nada sai, com a mesma resposta.
        assertThat(recuperacaoSenhaService.solicitar(matricula)).isEqualTo(respostaComConta);
        assertThat(codigosDe(ana) + codigosDe(bia)).isZero();
        assertThat(recuperacaoSenhaService.solicitar("nao-existe-" + matricula)).isEqualTo(respostaComConta);
    }

    private int codigosDe(UUID usuario) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM RECUPERACAO_SENHA WHERE USUARIO_ID = ?", Integer.class,
                usuario);
    }
}
