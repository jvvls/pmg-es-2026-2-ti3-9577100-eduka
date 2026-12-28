import { useState } from 'react'
import { Badge } from '../../../../../components/ui/Badge/Badge'
import { Button } from '../../../../../components/ui/Button/Button'
import { Painel } from '../../../../../components/layout/Dashboard/Dashboard'
import { BarraFiltros, CampoBusca, Opcoes } from '../../../../../components/ui/Filtros/Filtros'
import { Estado } from '../../../../../components/ui/Estado/Estado'
import { Moldura, Tabela } from '../../../../../components/ui/Tabela/Tabela'
import t from '../../../../../components/ui/Tabela/Tabela.module.css'
import { MenuBotao } from '../../../../../components/ui/MenuBotao/MenuBotao'
import { Paginacao } from '../../../../../components/ui/Paginacao/Paginacao'
import type { OpcaoSelect } from '../../../../../components/formulario/Select/Select'
import { usePaginacao } from '../../../../../hooks/usePaginacao'
import { OPCOES_PLANO, ROTULOS_PLANO, type Escola, type PlanoEscola, type UsoEscola as Uso } from '../../../../../types/escola/escola'
import { formatarCnpjCpf, paraBusca, somenteDigitos } from '../../../../../utils/formatters'
import { FiltroDropdown } from '../FiltroDropdown/FiltroDropdown'
import { UsoEscola } from '../UsoEscola/UsoEscola'
import styles from './EscolasTable.module.css'

type FiltroSituacao = 'todas' | 'ativas' | 'suspensas'

// 'sem-plano' pega escolas cadastradas antes do plano existir.
type FiltroPlano = 'todos' | PlanoEscola | 'sem-plano'

const OPCOES_FILTRO_PLANO: OpcaoSelect<FiltroPlano>[] = [
  { valor: 'todos', rotulo: 'Todos os planos' },
  ...OPCOES_PLANO,
  { valor: 'sem-plano', rotulo: 'Sem plano' },
]

function correspondeBusca(escola: Escola, busca: string): boolean {
  const termo = paraBusca(busca)
  if (!termo) return true

  // Só compara com o CNPJ o termo que pode ser um: "Escola 2" não traz todo CNPJ com 2.
  const digitos = /^[\d./\s-]+$/.test(termo) ? somenteDigitos(termo) : ''
  return (
    paraBusca(escola.nome).includes(termo) ||
    (escola.email !== null && paraBusca(escola.email).includes(termo)) ||
    (digitos !== '' && (escola.cnpjCpf?.includes(digitos) ?? false))
  )
}

function correspondePlano(escola: Escola, filtro: FiltroPlano): boolean {
  if (filtro === 'todos') return true
  if (filtro === 'sem-plano') return escola.plano === null
  return escola.plano === filtro
}

type EscolasTableProps = {
  escolas: Escola[]
  /** Uso de cada escola, pelo id. Escola sem entrada fica sem a linha de uso. */
  uso?: Record<string, Uso>
  carregando: boolean
  erro: string | null
  /** Escola com PATCH em andamento, para travar os botões da linha. */
  alternandoId: string | null
  onTentarNovamente: () => void
  onVer: (escola: Escola) => void
  onEditar: (escola: Escola) => void
  onFaturas: (escola: Escola) => void
  onAlternarSituacao: (escola: Escola) => void
}

/** Tabela das escolas, com busca e filtros por situação e plano. */
export function EscolasTable({
  escolas,
  uso = {},
  carregando,
  erro,
  alternandoId,
  onTentarNovamente,
  onVer,
  onEditar,
  onFaturas,
  onAlternarSituacao,
}: EscolasTableProps) {
  const [busca, setBusca] = useState('')
  const [filtroPlano, setFiltroPlano] = useState<FiltroPlano>('todos')
  const [filtroSituacao, setFiltroSituacao] = useState<FiltroSituacao>('todas')

  // Busca e plano primeiro, para os contadores de situação refletirem os dois.
  const filtradas = escolas.filter((e) => correspondeBusca(e, busca) && correspondePlano(e, filtroPlano))
  const ativas = filtradas.filter((e) => e.ativo)
  const suspensas = filtradas.filter((e) => !e.ativo)
  const visiveis = filtroSituacao === 'ativas' ? ativas : filtroSituacao === 'suspensas' ? suspensas : filtradas
  const { paginacao, topo } = usePaginacao<Escola, HTMLElement>(visiveis, {
    reiniciarCom: `${busca}|${filtroPlano}|${filtroSituacao}`,
  })

  const opcoesSituacao: { valor: FiltroSituacao; rotulo: string }[] = [
    { valor: 'todas', rotulo: `Todas (${filtradas.length})` },
    { valor: 'ativas', rotulo: `Ativas (${ativas.length})` },
    { valor: 'suspensas', rotulo: `Suspensas (${suspensas.length})` },
  ]

  let mensagemVazia = 'Nenhuma escola com os filtros selecionados.'
  if (escolas.length === 0) mensagemVazia = 'Nenhuma escola cadastrada ainda.'
  else if (busca.trim()) mensagemVazia = 'Nenhuma escola encontrada para a busca.'

  return (
    <Painel titulo="Escolas cadastradas">
      <div className={styles.conteudo}>
        <BarraFiltros>
          <CampoBusca
            rotulo="Buscar escola por nome, CNPJ ou e-mail"
            placeholder="Procurar por nome, CNPJ ou e-mail"
            valor={busca}
            onChange={setBusca}
          />
          <FiltroDropdown
            aria-label="Filtrar por plano"
            opcoes={OPCOES_FILTRO_PLANO}
            valor={filtroPlano}
            valorPadrao="todos"
            onChange={setFiltroPlano}
          />
          <Opcoes rotulo="Filtrar por situação" opcoes={opcoesSituacao} valor={filtroSituacao} onChange={setFiltroSituacao} />
        </BarraFiltros>

        <Moldura ref={topo} aria-label="Lista de escolas" aria-busy={carregando}>
          {carregando && <Estado tipo="carregando">Carregando escolas…</Estado>}
          {!carregando && erro && (
            <Estado tipo="erro" onTentarDeNovo={onTentarNovamente}>
              {erro}
            </Estado>
          )}
          {!carregando && !erro && visiveis.length === 0 && <Estado tipo="vazio">{mensagemVazia}</Estado>}

          {!carregando && !erro && visiveis.length > 0 && (
            <Tabela rotulo="Escolas" larguraMinima={940}>
              <thead>
                <tr>
                  <th scope="col">Escola</th>
                  <th scope="col">CNPJ</th>
                  <th scope="col">Plano</th>
                  <th scope="col">Uso</th>
                  <th scope="col">Situação</th>
                  <th scope="col" className={t.acoes}>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginacao.itensDaPagina.map((escola) => (
                  <tr key={escola.id} className={escola.ativo ? undefined : t.inativa}>
                    <td className={`${t.principal} ${styles.escola}`}>
                      <span>{escola.nome}</span>
                      {escola.email && <span className={t.subtexto}>{escola.email}</span>}
                    </td>
                    <td data-rotulo="CNPJ" className={t.semQuebra}>
                      {escola.cnpjCpf ? formatarCnpjCpf(escola.cnpjCpf) : 'Sem CNPJ'}
                    </td>
                    <td data-rotulo="Plano">{escola.plano ? ROTULOS_PLANO[escola.plano] : 'Sem plano'}</td>
                    <td data-rotulo="Uso" className={styles.uso}>
                      <UsoEscola uso={uso[escola.id]} />
                    </td>
                    <td data-rotulo="Situação">
                      {escola.ativo ? (
                        <Badge tone="success" icon="check">
                          Ativa
                        </Badge>
                      ) : (
                        <Badge tone="danger">Suspensa</Badge>
                      )}
                    </td>
                    <td className={t.acoes}>
                      <Button size="sm" icon="eye" onClick={() => onVer(escola)}>
                        Ver
                      </Button>
                      <Button size="sm" icon="edit" onClick={() => onEditar(escola)}>
                        Editar
                      </Button>
                      {/* Faturas e suspender ficam no "⋯": o suspender corta o acesso da escola inteira. */}
                      <MenuBotao
                        somenteIcone
                        icon="more"
                        size="sm"
                        disabled={alternandoId === escola.id}
                        itens={[
                          {
                            id: 'faturas',
                            rotulo: 'Faturas',
                            descricao: 'O que a escola paga ao Eduka',
                            icone: 'dollarSign',
                            onSelecionar: () => onFaturas(escola),
                          },
                          {
                            id: 'alternar',
                            rotulo: escola.ativo ? 'Suspender' : 'Reativar',
                            descricao: escola.ativo
                              ? 'Corta o acesso da escola; pede confirmação antes'
                              : 'Devolve o acesso da escola',
                            icone: escola.ativo ? 'pause' : 'check',
                            perigo: escola.ativo,
                            onSelecionar: () => onAlternarSituacao(escola),
                          },
                        ]}
                      >
                        {`Mais ações para ${escola.nome}`}
                      </MenuBotao>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </Moldura>
        {!carregando && !erro && <Paginacao paginacao={paginacao} rotulo="Páginas das escolas" />}
      </div>
    </Painel>
  )
}
