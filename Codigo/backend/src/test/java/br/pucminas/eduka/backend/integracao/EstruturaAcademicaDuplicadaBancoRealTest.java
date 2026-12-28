package br.pucminas.eduka.backend.integracao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.UUID;

import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import br.pucminas.eduka.backend.domain.academico.Turno;
import br.pucminas.eduka.backend.dto.academico.CursoRequest;
import br.pucminas.eduka.backend.dto.academico.DisciplinaRequest;
import br.pucminas.eduka.backend.dto.academico.PeriodoLetivoRequest;
import br.pucminas.eduka.backend.dto.academico.TurmaRequest;
import br.pucminas.eduka.backend.exception.comum.RegistroDuplicadoException;
import br.pucminas.eduka.backend.service.academico.AcademicoSecretariaService;

/** Curso, disciplina, periodo letivo e turma repetidos na mesma escola sao recusados. */
class EstruturaAcademicaDuplicadaBancoRealTest extends BancoRealTest {

    @Autowired
    private AcademicoSecretariaService service;

    private UUID escola;

    @BeforeEach
    void entrar() {
        escola = dados.escola();
        entrarComo("SECRETARIA", escola);
    }

    private static CursoRequest curso(String nome, String codigo) {
        CursoRequest request = new CursoRequest();
        request.setNome(nome);
        request.setCodigo(codigo);
        return request;
    }

    private static DisciplinaRequest disciplina(String nome, String codigo) {
        DisciplinaRequest request = new DisciplinaRequest();
        request.setNome(nome);
        request.setCodigo(codigo);
        request.setCargaHoraria(80);
        return request;
    }

    private static PeriodoLetivoRequest periodo(String nome) {
        PeriodoLetivoRequest request = new PeriodoLetivoRequest();
        request.setNome(nome);
        request.setDataInicio(LocalDate.now());
        request.setDataFim(LocalDate.now().plusMonths(5));
        return request;
    }

    private static TurmaRequest turma(String nome, Long periodoId, Long cursoId, Turno turno) {
        TurmaRequest request = new TurmaRequest();
        request.setNome(nome);
        request.setPeriodoLetivoId(periodoId);
        request.setCursoId(cursoId);
        request.setTurno(turno);
        request.setVagas(30);
        return request;
    }

    private static void recusa(ThrowingCallable acao, String mensagem) {
        assertThatThrownBy(acao).isInstanceOf(RegistroDuplicadoException.class).hasMessage(mensagem);
    }

    @Test
    void cursoRepetePeloCodigoQuandoOsDoisTemSenaoPeloNome() {
        service.cadastrarCurso(escola, curso("Ensino Médio", "EM"));

        recusa(() -> service.cadastrarCurso(escola, curso("Outro nome", " em ")),
                "Ja existe curso com este codigo nesta escola");
        recusa(() -> service.cadastrarCurso(escola, curso("ENSINO MEDIO", null)),
                "Ja existe curso com este nome nesta escola");
        // Codigo diferente distingue cursos de mesmo nome.
        assertThat(service.cadastrarCurso(escola, curso("Ensino Médio", "EM-N")).getId()).isNotNull();
        // Em outra escola, o mesmo curso e outro cadastro.
        UUID outra = dados.escola();
        entrarComo("SECRETARIA", outra);
        assertThat(service.cadastrarCurso(outra, curso("Ensino Médio", "EM")).getId()).isNotNull();
    }

    @Test
    void disciplinaRepetePeloCodigoQuandoAsDuasTemSenaoPeloNome() {
        service.cadastrarDisciplina(escola, disciplina("Matemática", null));
        Long fisica = service.cadastrarDisciplina(escola, disciplina("Física", "FIS")).getId();

        recusa(() -> service.cadastrarDisciplina(escola, disciplina("matematica", null)),
                "Ja existe disciplina com este nome neste curso");
        recusa(() -> service.cadastrarDisciplina(escola, disciplina("Outra", "fis")),
                "Ja existe disciplina com este codigo neste curso");
        recusa(() -> service.atualizarDisciplina(escola, fisica, disciplina("Matemática", null)),
                "Ja existe disciplina com este nome neste curso");
    }

    @Test
    void mesmaDisciplinaEmCursosDiferentesEAceita() {
        Long fundamental = service.cadastrarCurso(escola, curso("Fundamental", null)).getId();
        Long medio = service.cadastrarCurso(escola, curso("Médio", null)).getId();
        for (String codigo : new String[] { null, "MAT" }) {
            String nome = "Matemática " + codigo;
            service.cadastrarDisciplina(escola, noCurso(fundamental, disciplina(nome, codigo)));
            Long doMedio = service.cadastrarDisciplina(escola, noCurso(medio, disciplina(nome, codigo))).getId();
            Long semCurso = service.cadastrarDisciplina(escola, disciplina(nome, codigo)).getId();

            String mensagem = "Ja existe disciplina com este %s neste curso".formatted(codigo == null ? "nome" : "codigo");
            recusa(() -> service.cadastrarDisciplina(escola, noCurso(medio, disciplina(nome, codigo))), mensagem);
            // Mudar so o curso confere no curso novo, inclusive ao tirar o curso.
            recusa(() -> service.atualizarDisciplina(escola, doMedio, noCurso(fundamental, disciplina(nome, codigo))),
                    mensagem);
            recusa(() -> service.atualizarDisciplina(escola, doMedio, disciplina(nome, codigo)), mensagem);
            recusa(() -> service.atualizarDisciplina(escola, semCurso, noCurso(medio, disciplina(nome, codigo))),
                    mensagem);
        }
    }

    private static DisciplinaRequest noCurso(Long cursoId, DisciplinaRequest request) {
        request.setCursoId(cursoId);
        return request;
    }

    @Test
    void periodoRepetePeloNome() {
        service.cadastrarPeriodoLetivo(escola, periodo("2027 Único"));
        Long segundo = service.cadastrarPeriodoLetivo(escola, periodo("2028")).getId();

        recusa(() -> service.cadastrarPeriodoLetivo(escola, periodo("2027 unico")),
                "Ja existe periodo letivo com este nome nesta escola");
        recusa(() -> service.atualizarPeriodoLetivo(escola, segundo, periodo("2027 Único")),
                "Ja existe periodo letivo com este nome nesta escola");
        // Mudar so as datas nao confere o nome contra ele mesmo.
        assertThat(service.atualizarPeriodoLetivo(escola, segundo, periodo("2028")).getNome()).isEqualTo("2028");
    }

    @Test
    void turmaRepetePeloNomeNoMesmoCursoPeriodoETurno() {
        Long periodo = service.cadastrarPeriodoLetivo(escola, periodo("2027")).getId();
        Long outroPeriodo = service.cadastrarPeriodoLetivo(escola, periodo("2028")).getId();
        Long curso = service.cadastrarCurso(escola, curso("Médio", null)).getId();
        Long outroCurso = service.cadastrarCurso(escola, curso("Fundamental", null)).getId();
        service.cadastrarTurma(escola, turma("1º A", periodo, curso, Turno.MATUTINO));
        String mensagem = "Ja existe turma com este nome no mesmo curso, periodo letivo e turno";

        recusa(() -> service.cadastrarTurma(escola, turma("1º a", periodo, curso, Turno.MATUTINO)), mensagem);
        Long noite = service.cadastrarTurma(escola, turma("1º A", periodo, curso, Turno.NOTURNO)).getId();
        service.cadastrarTurma(escola, turma("1º A", outroPeriodo, curso, Turno.MATUTINO));
        service.cadastrarTurma(escola, turma("1º A", periodo, outroCurso, Turno.MATUTINO));

        recusa(() -> service.atualizarTurma(escola, noite, turma("1º A", periodo, curso, Turno.MATUTINO)), mensagem);
    }

    /** Duplicatas anteriores a regra continuam editaveis enquanto o campo repetido nao muda. */
    @Test
    void duplicataAntigaContinuaEditavelEmOutrosCampos() {
        Long antigo = cursoGravado("Letras", "LET");
        cursoGravado("Letras", "LET");
        CursoRequest edicao = curso("Letras", "LET");
        edicao.setDescricao("Descricao nova");
        assertThat(service.atualizarCurso(escola, antigo, edicao).getDescricao()).isEqualTo("Descricao nova");

        // E da para desfazer a repeticao dando um codigo so para um deles.
        Long semCodigo = cursoGravado("Artes", null);
        cursoGravado("Artes", null);
        assertThat(service.atualizarCurso(escola, semCodigo, curso("Artes", "ART")).getCodigo()).isEqualTo("ART");

        Long periodo = service.cadastrarPeriodoLetivo(escola, periodo("2027")).getId();
        Long turma = turmaGravada(periodo, antigo);
        turmaGravada(periodo, antigo);
        TurmaRequest maisVagas = turma("1A", periodo, antigo, Turno.MATUTINO);
        maisVagas.setVagas(45);
        assertThat(service.atualizarTurma(escola, turma, maisVagas).getVagas()).isEqualTo(45);
    }

    private Long cursoGravado(String nome, String codigo) {
        return jdbc.queryForObject("INSERT INTO curso (escola_id, nome, codigo) VALUES (?, ?, ?) RETURNING id",
                Long.class, escola, nome, codigo);
    }

    private Long turmaGravada(Long periodo, Long curso) {
        return jdbc.queryForObject("INSERT INTO turma (escola_id, periodo_letivo_id, curso_id, nome, vagas, turno) "
                + "VALUES (?, ?, ?, '1A', 30, 'MATUTINO') RETURNING id", Long.class, escola, periodo, curso);
    }
}
