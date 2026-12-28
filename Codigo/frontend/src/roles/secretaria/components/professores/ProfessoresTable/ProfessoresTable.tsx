import type { Ref } from 'react'
import { Badge } from '../../../../../components/ui/Badge/Badge'
import { Button } from '../../../../../components/ui/Button/Button'
import { Dica } from '../../../../../components/ui/Dica/Dica'
import { Estado } from '../../../../../components/ui/Estado/Estado'
import { MenuBotao, type ItemMenu } from '../../../../../components/ui/MenuBotao/MenuBotao'
import { Paginacao } from '../../../../../components/ui/Paginacao/Paginacao'
import { Moldura, Tabela } from '../../../../../components/ui/Tabela/Tabela'
import t from '../../../../../components/ui/Tabela/Tabela.module.css'
import type { EstadoPaginacao } from '../../../../../hooks/usePaginacao'
import { ROTULOS_VINCULO, type Professor } from '../../../../../types/pessoas/professor'
import type { VisaoAlocacoes } from '../AlocacoesProfessorModal/AlocacoesProfessorModal'
import styles from './ProfessoresTable.module.css'

const SEM_DADO = '—'

/**
 * As ações raras da linha, no menu "⋯": reenviar o acesso (só a quem ainda
 * não entrou), inativar ou reativar e excluir. Ver e Editar ficam à vista.
 */
function maisAcoesDoProfessor(
  professor: Professor,
  { onReenviarAcesso, onAlternarSituacao, onExcluir }: Pick<
    ProfessoresTableProps,
    'onReenviarAcesso' | 'onAlternarSituacao' | 'onExcluir'
  >,
): ItemMenu[] {
  const itens: ItemMenu[] = []
  if (professor.ativo && professor.aguardandoPrimeiroAcesso) {
    itens.push({
      id: 'reenviar',
      rotulo: 'Reenviar acesso',
      descricao: 'Gera uma nova senha provisória e manda o e-mail de novo',
      icone: 'mail',
      onSelecionar: () => onReenviarAcesso(professor),
    })
  }
  itens.push(
    {
      id: 'alternar',
      rotulo: professor.ativo ? 'Inativar' : 'Reativar',
      descricao: professor.ativo ? 'Afastamento temporário, como licença' : 'Encerra o afastamento',
      icone: professor.ativo ? 'pause' : 'check',
      onSelecionar: () => onAlternarSituacao(professor),
    },
    {
      id: 'excluir',
      rotulo: 'Excluir',
      descricao: 'Quando o professor saiu da escola',
      icone: 'trash',
      perigo: true,
      onSelecionar: () => onExcluir(professor),
    },
  )
  return itens
}

type ProfessoresTableProps = {
  /** A página de professores; null até a primeira resposta do backend. */
  paginacao: EstadoPaginacao<Professor> | null
  /** Recebe o topo da tabela, para onde a troca de página rola. */
  topo: Ref<HTMLElement>
  carregando: boolean
  /** Outra página ou busca a caminho: a lista atual fica e a navegação espera. */
  atualizando: boolean
  erro: string | null
  /** Mensagem quando a página fica vazia. */
  mensagemVazia: string
  /** Professor com inativação/reativação em andamento. */
  alternandoId: string | null
  /** Professor com o reenvio do acesso em andamento. */
  reenviandoId: string | null
  onTentarNovamente: () => void
  onVer: (professor: Professor) => void
  /**
   * Disciplinas e turmas não vêm na listagem (dependem das alocações): cada
   * botão abre um modal que busca as do professor.
   */
  onVerAlocacoes: (professor: Professor, visao: VisaoAlocacoes) => void
  onEditar: (professor: Professor) => void
  onAlternarSituacao: (professor: Professor) => void
  onReenviarAcesso: (professor: Professor) => void
  onExcluir: (professor: Professor) => void
}

/** Tabela de professores, com os estados de carregando, erro e vazio. */
export function ProfessoresTable({
  paginacao,
  topo,
  carregando,
  atualizando,
  erro,
  mensagemVazia,
  alternandoId,
  reenviandoId,
  onTentarNovamente,
  onVer,
  onVerAlocacoes,
  onEditar,
  onAlternarSituacao,
  onReenviarAcesso,
  onExcluir,
}: ProfessoresTableProps) {
  const professores = !erro && paginacao ? paginacao.itensDaPagina : []
  return (
    <>
      <Moldura ref={topo} aria-label="Professores cadastrados" aria-busy={atualizando}>
        <Tabela larguraMinima={780}>
            <thead>
              <tr>
                <th scope="col">Professor</th>
                <th scope="col">Alocação</th>
                <th scope="col">Vínculo</th>
                <th scope="col">Situação</th>
                <th scope="col" className={t.acoes}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {professores.map((professor) => (
                  <tr key={professor.id} className={professor.ativo ? undefined : t.inativa}>
                    <td className={t.principal}>
                      <strong>{professor.nome}</strong>
                      {professor.email && <span className={t.subtexto}>{professor.email}</span>}
                    </td>
                    <td data-rotulo="Alocação">
                      <div className={styles.alocacao}>
                        <Button
                          size="sm"
                          icon="book"
                          aria-label={`Disciplinas de ${professor.nome}`}
                          onClick={() => onVerAlocacoes(professor, 'disciplinas')}
                        >
                          Disciplinas
                        </Button>
                        <Button
                          size="sm"
                          icon="users"
                          aria-label={`Turmas de ${professor.nome}`}
                          onClick={() => onVerAlocacoes(professor, 'turmas')}
                        >
                          Turmas
                        </Button>
                      </div>
                    </td>
                    <td data-rotulo="Vínculo">
                      {professor.vinculo ? ROTULOS_VINCULO[professor.vinculo] : SEM_DADO}
                    </td>
                    <td data-rotulo="Situação">
                      <div className={styles.situacao}>
                        {professor.ativo ? (
                          <Badge tone="success">Ativo</Badge>
                        ) : (
                          <Badge tone="neutral">Inativo</Badge>
                        )}
                        {professor.ativo && professor.aguardandoPrimeiroAcesso && (
                          <Dica texto="Ainda não definiu a senha. O acesso vale por alguns dias; depois, reenvie.">
                            <Badge tone="warning">Aguardando acesso</Badge>
                          </Dica>
                        )}
                      </div>
                    </td>
                    <td className={t.acoes}>
                      <Button size="sm" icon="eye" onClick={() => onVer(professor)}>
                        Ver
                      </Button>
                      <Button size="sm" icon="edit" onClick={() => onEditar(professor)}>
                        Editar
                      </Button>
                      <MenuBotao
                        somenteIcone
                        icon="more"
                        size="sm"
                        itens={maisAcoesDoProfessor(professor, { onReenviarAcesso, onAlternarSituacao, onExcluir })}
                        // Enquanto reenvia, inativa ou reativa este professor, o menu dele espera.
                        disabled={reenviandoId === professor.id || alternandoId === professor.id}
                      >
                        {`Mais ações para ${professor.nome}`}
                      </MenuBotao>
                    </td>
                  </tr>
                ))}
            </tbody>
        </Tabela>

        {carregando && <Estado tipo="carregando">Carregando professores…</Estado>}
        {!carregando && erro && (
          <Estado tipo="erro" onTentarDeNovo={onTentarNovamente}>
            {erro}
          </Estado>
        )}
        {!carregando && !erro && professores.length === 0 && <Estado tipo="vazio">{mensagemVazia}</Estado>}
      </Moldura>
      {paginacao && !erro && (
        <Paginacao paginacao={paginacao} rotulo="Páginas dos professores" carregando={atualizando} />
      )}
    </>
  )
}
