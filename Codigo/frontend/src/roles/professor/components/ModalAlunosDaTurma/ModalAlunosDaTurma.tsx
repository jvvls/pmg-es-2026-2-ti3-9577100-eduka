import { useCallback } from 'react'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { ItemLista, Lista } from '../../../../components/ui/Lista/Lista'
import { EstadoDashboard, PainelVazio } from '../../../../components/layout/Dashboard/Dashboard'
import { Modal } from '../../../../components/modal/Modal/Modal'
import { useCarregamento } from '../../../../hooks/useCarregamento'
import { listarAlunosDaTurma } from '../../../../services/portal/portalProfessorService'
import { ROTULOS_STATUS_MATRICULA } from '../../../../types/academico/matricula'
import type { AlunoDaTurma, TurmaDoProfessor } from '../../../../types/academico/turmaProfessor'

const SEM_ALUNOS: AlunoDaTurma[] = []

/** Ver alunos (IU13): quem está matriculado na turma do professor, só para consulta. */
export function ModalAlunosDaTurma({ turma, onFechar }: { turma: TurmaDoProfessor; onFechar: () => void }) {
  const buscar = useCallback((signal: AbortSignal) => listarAlunosDaTurma(turma.id, signal), [turma.id])
  const { dados: alunos, carregando, erro, recarregar } = useCarregamento(
    buscar,
    SEM_ALUNOS,
    'Turma não encontrada entre as suas.',
  )
  const ativos = alunos.filter((a) => a.situacao === 'ATIVA').length

  return (
    <Modal
      titulo={`Alunos · ${turma.nome}`}
      subtitulo={carregando || erro ? turma.cursoNome : `${ativos} ${ativos === 1 ? 'aluno ativo' : 'alunos ativos'}`}
      tamanho="medio"
      onFechar={onFechar}
      rodape={
        <Button variant="primary" onClick={onFechar}>
          Fechar
        </Button>
      }
    >
      <EstadoDashboard carregando={carregando} erro={erro} onTentarDeNovo={recarregar} />
      {!carregando && !erro && alunos.length === 0 && (
        <PainelVazio>Nenhum aluno matriculado nesta turma.</PainelVazio>
      )}
      {alunos.length > 0 && (
        <Lista rotulo={`Alunos da turma ${turma.nome}`}>
          {alunos.map((aluno) => (
            <ItemLista
              key={aluno.alunoId}
              titulo={aluno.nome ?? 'Aluno'}
              detalhe={`Matrícula ${aluno.numeroMatricula}`}
              fim={
                <Badge tone={aluno.situacao === 'ATIVA' ? 'success' : 'neutral'}>
                  {ROTULOS_STATUS_MATRICULA[aluno.situacao]}
                </Badge>
              }
            />
          ))}
        </Lista>
      )}
    </Modal>
  )
}
