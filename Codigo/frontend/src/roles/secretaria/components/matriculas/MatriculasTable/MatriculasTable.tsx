import { Badge } from '../../../../../components/ui/Badge/Badge'
import { Button } from '../../../../../components/ui/Button/Button'
import { ROTULOS_STATUS_MATRICULA, TOM_DO_STATUS, type Matricula } from '../../../../../types/academico/matricula'
import { TabelaDoBackend, type ListaDoBackend } from '../../academico/PainelSecretaria/comum'
import { formatarData } from '../../../../../utils/formatacao'
import t from '../../../../../components/ui/Tabela/Tabela.module.css'

type MatriculasTableProps = {
  /** A página de matrículas da turma, vinda do useListaPaginada. */
  lista: ListaDoBackend<Matricula>
  mensagemVazia: string
  onVer: (matricula: Matricula) => void
  onAlterar: (matricula: Matricula) => void
}

/**
 * Alunos de uma turma, com a situação da matrícula e as ações de ver e
 * alterar. A
 * observação, quase sempre vazia, aparece embaixo do nome em vez de ocupar
 * uma coluna. A página vem do backend.
 */
export function MatriculasTable({ lista, mensagemVazia, onVer, onAlterar }: MatriculasTableProps) {
  return (
    <TabelaDoBackend
      colunas={['Aluno', 'Matriculado em', 'Situação', '']}
      vazio={mensagemVazia}
      rotuloPaginacao="Páginas das matrículas"
      carregandoTexto="Carregando as matrículas da turma…"
      lista={lista}
      linha={(m) => (
        <tr key={m.id}>
          <td className={t.principal}>
            {m.alunoNome ?? '—'}
            <span className={t.subtexto}>Nº {m.alunoNumeroMatricula}</span>
            {m.observacao && <span className={t.subtexto}>{m.observacao}</span>}
          </td>
          <td className={t.semQuebra}>{formatarData(m.dataMatricula)}</td>
          <td>
            <Badge tone={TOM_DO_STATUS[m.status]}>{ROTULOS_STATUS_MATRICULA[m.status]}</Badge>
          </td>
          <td className={t.acoes}>
            <Button size="sm" icon="eye" onClick={() => onVer(m)}>
              Ver
            </Button>
            <Button size="sm" icon="edit" onClick={() => onAlterar(m)}>
              Alterar
            </Button>
          </td>
        </tr>
      )}
    />
  )
}
