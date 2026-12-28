import { SecaoTurmas, TurmaComDisciplinas } from '../../../../components/academico/SecaoTurmas/SecaoTurmas'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { ROTULOS_TURNO } from '../../../../types/academico/alocacao'
import { ROTULOS_STATUS_MATRICULA, TOM_DO_STATUS } from '../../../../types/academico/matricula'
import type { TurmaDoAluno } from '../../../../types/portal/portalAluno'
import { formatarData } from '../../../../utils/formatacao'
import { plural } from '../../../../utils/formatters'
import styles from './TurmasDoAluno.module.css'

type TurmasDoAlunoProps = {
  turmas: TurmaDoAluno[]
  carregando: boolean
  erro: string | null
  onTentarNovamente: () => void
}

/**
 * Turmas do aluno, uma embaixo da outra (ativas primeiro, como o backend
 * devolve), com a grade de disciplinas e os professores.
 */
export function TurmasDoAluno({ turmas, carregando, erro, onTentarNovamente }: TurmasDoAlunoProps) {
  const total = turmas.length
  return (
    <SecaoTurmas
      titulo="Minhas turmas"
      resumo={`${total} ${plural(total, 'turma', 'turmas')} com as disciplinas e os professores de cada uma.`}
      carregando={carregando}
      erro={erro}
      onTentarNovamente={onTentarNovamente}
      textoCarregando="Carregando suas turmas…"
      vazio="Você ainda não está matriculado em nenhuma turma."
      itens={turmas.map((t) => ({ chave: t.matriculaId, conteudo: <Turma turma={t} /> }))}
    />
  )
}

function Turma({ turma: t }: { turma: TurmaDoAluno }) {
  const cargaTotal = t.disciplinas.reduce((soma, d) => soma + d.cargaHoraria, 0)
  const qtd = t.disciplinas.length

  return (
    <TurmaComDisciplinas
      nome={t.turmaNome}
      codigo={t.turmaCodigo}
      situacao={
        <Badge tone={TOM_DO_STATUS[t.situacaoMatricula]}>{ROTULOS_STATUS_MATRICULA[t.situacaoMatricula]}</Badge>
      }
      etiquetas={[
        t.cursoNome,
        `Período ${t.periodoLetivoNome}`,
        ROTULOS_TURNO[t.turno],
        `Matrícula em ${formatarData(t.dataMatricula)}`,
      ]}
      resumo={`${qtd} ${plural(qtd, 'disciplina', 'disciplinas')} · ${cargaTotal} h no total`}
      semDisciplinas="A grade desta turma ainda não tem disciplinas."
      disciplinas={t.disciplinas.map((d) => ({
        id: d.id,
        nome: d.nome,
        codigo: d.codigo,
        detalhe: (
          <>
            {d.professorNome ?? 'Professor a definir'} <span className={styles.semQuebra}>· {d.cargaHoraria} h</span>
          </>
        ),
      }))}
    />
  )
}
