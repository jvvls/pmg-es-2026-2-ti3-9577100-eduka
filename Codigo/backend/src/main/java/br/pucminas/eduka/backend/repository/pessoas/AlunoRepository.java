package br.pucminas.eduka.backend.repository.pessoas;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.pucminas.eduka.backend.domain.pessoas.Aluno;

public interface AlunoRepository extends JpaRepository<Aluno, UUID> {

    List<Aluno> findAllByEscolaId(UUID escolaId);

    /** Inativos (ainda nao anonimizados) da escola, inativados ate {@code inativadosAte}: ja cumpriram a retencao. */
    @Query("SELECT a.id FROM Aluno a WHERE a.escolaId = :escolaId AND a.ativo = false "
            + "AND a.anonimizadoEm IS NULL AND a.inativadoEm <= :inativadosAte")
    List<UUID> listarInativosAte(@Param("escolaId") UUID escolaId, @Param("inativadosAte") Instant inativadosAte);

    long countByEscolaId(UUID escolaId);

    /** Alunos que ainda contam na escola: o anonimizado ja saiu. */
    long countByEscolaIdAndAnonimizadoEmIsNull(UUID escolaId);

    /**
     * Alunos na situacao SEM_TURMA de {@code AlunoResponse.Situacao}: ativos
     * no cadastro e sem matricula ATIVA nem TRANCADA (o trancado tem turma).
     */
    @Query("SELECT COUNT(a) FROM Aluno a WHERE a.escolaId = :escolaId AND a.anonimizadoEm IS NULL AND a.ativo = true "
            + "AND NOT EXISTS (SELECT 1 FROM MatriculaTurma m WHERE m.escolaId = :escolaId AND m.aluno.id = a.id "
            + "AND m.status IN (br.pucminas.eduka.backend.domain.academico.StatusMatricula.ATIVA, "
            + "br.pucminas.eduka.backend.domain.academico.StatusMatricula.TRANCADA))")
    long contarSemTurma(@Param("escolaId") UUID escolaId);

    /** Alunos que podem receber matricula: nem anonimizados nem inativados pela escola. */
    long countByEscolaIdAndAnonimizadoEmIsNullAndAtivoTrue(UUID escolaId);

    Optional<Aluno> findByIdAndEscolaId(UUID id, UUID escolaId);

    /** Aluno dono do login (portal do aluno). */
    Optional<Aluno> findByUsuarioIdAndEscolaId(UUID usuarioId, UUID escolaId);

    // Sem diferenciar maiusculas, como o login por matricula (UsuarioRepository.findAllByMatriculaDoAluno).
    boolean existsByEscolaIdAndMatriculaIgnoreCase(UUID escolaId, String matricula);

    boolean existsByEscolaIdAndMatriculaIgnoreCaseAndIdNot(UUID escolaId, String matricula, UUID id);
}