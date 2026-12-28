import { useCallback, useState } from 'react'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { CampoPeriodo, type Periodo } from '../../../../components/formulario/CampoPeriodo/CampoPeriodo'
import { ModalComprovante } from '../../../../components/financeiro/Comprovante/ModalComprovante'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { BarraFiltros, Opcoes } from '../../../../components/ui/Filtros/Filtros'
import f from '../../../../components/ui/Filtros/Filtros.module.css'
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao'
import { StatCard, StatCards } from '../../../../components/ui/StatCard/StatCard'
import { Moldura, Tabela } from '../../../../components/ui/Tabela/Tabela'
import t from '../../../../components/ui/Tabela/Tabela.module.css'
import { usePaginacao } from '../../../../hooks/usePaginacao'
import { buscarComprovante, buscarHistoricoFinanceiro } from '../../../../services/financeiro/pagamentoAlunoService'
import {
  podePagar,
  ROTULOS_FORMA_PAGAMENTO,
  rotuloBaixaManual,
  ROTULOS_STATUS_COBRANCA_ALUNO,
  type CobrancaDoHistorico,
  type HistoricoFinanceiro,
} from '../../../../types/financeiro/pagamentoAluno'
import { formatarMoeda, hojeIso, plural } from '../../../../utils/formatters'
import { formatarData } from '../../../../utils/formatacao'
import { ModalPagamento } from '../../components/ModalPagamento/ModalPagamento'
import { ProximaMensalidade } from '../../components/ProximaMensalidade/ProximaMensalidade'
import { TOM_STATUS_COBRANCA as TOM_STATUS } from '../../formatacao'
import { useDadosDoAluno } from '../../hooks/useDadosDoAluno'
import { AlunoLayout } from '../../layouts/AlunoLayout'
import { IndicadorAjuda } from '../../../../components/ajuda/IndicadorAjuda/IndicadorAjuda'
import styles from './Pagamentos.module.css'

/** Como a cobrança foi paga: pagamento online registrado, ou só a data da baixa feita pela escola. */
function descreverPagamento(c: CobrancaDoHistorico): string | null {
  if (c.pagamento) {
    const como = c.pagamento.forma
      ? ROTULOS_FORMA_PAGAMENTO[c.pagamento.forma]
      : rotuloBaixaManual('Baixa pela escola', c.pagamento.formaManual)
    const devolvido =
      c.pagamento.valorEstornado > 0 ? ` · ${formatarMoeda(c.pagamento.valorEstornado)} devolvidos` : ''
    return `${como} em ${formatarData(c.pagamento.dataPagamento)}${devolvido}`
  }
  if (c.pagaEm) return `Baixa pela escola em ${new Date(c.pagaEm).toLocaleDateString('pt-BR')}`
  return null
}

type FiltroHistorico = 'TODAS' | 'EM_ABERTO' | 'PAGAS' | 'CANCELADAS'

const FILTROS: FiltroHistorico[] = ['TODAS', 'EM_ABERTO', 'PAGAS', 'CANCELADAS']

const ROTULOS_FILTRO: Record<FiltroHistorico, string> = {
  TODAS: 'Todas',
  EM_ABERTO: 'Em aberto',
  PAGAS: 'Pagas',
  CANCELADAS: 'Canceladas',
}

function passaNaSituacao(cobranca: CobrancaDoHistorico, filtro: FiltroHistorico): boolean {
  switch (filtro) {
    case 'TODAS':
      return true
    case 'EM_ABERTO':
      return podePagar(cobranca.status)
    case 'PAGAS':
      return cobranca.status === 'PAGA'
    case 'CANCELADAS':
      return cobranca.status === 'CANCELADA'
  }
}

/** Datas ISO: a comparação de texto já segue a ordem do calendário. */
function passaNoPeriodo(cobranca: CobrancaDoHistorico, periodo: Periodo | null): boolean {
  return !periodo || (cobranca.dataVencimento >= periodo.de && cobranca.dataVencimento <= periodo.ate)
}

/**
 * Pagamentos do aluno (IU17): a próxima mensalidade em destaque, os cards de
 * resumo e o histórico de todas as cobranças, com filtros de situação e de
 * período de vencimento. Em aberto tem Pagar (escolhe PIX ou boleto e vê o QR
 * Code ou a linha digitável no Eduka); paga online tem Ver comprovante.
 */
export function Pagamentos() {
  const { dados: historico, carregando, erro, recarregar } = useDadosDoAluno<HistoricoFinanceiro | null>(
    buscarHistoricoFinanceiro,
    null,
  )
  /** Cobrança com o modal de pagamento aberto. */
  const [pagando, setPagando] = useState<CobrancaDoHistorico | null>(null)
  const [pagouAlguma, setPagouAlguma] = useState(false)
  /** `comprovanteUrl` do pagamento cujo comprovante está aberto. */
  const [comprovanteDe, setComprovanteDe] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<FiltroHistorico>('TODAS')
  const [periodo, setPeriodo] = useState<Periodo | null>(null)

  const cobrancas = historico?.cobrancas ?? []
  // Em aberto: a que vence (ou venceu) primeiro vem antes. A primeira é a "próxima".
  const emAberto = cobrancas
    .filter((c) => podePagar(c.status))
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento))
  const proxima = emAberto[0]
  // Os contadores das pílulas respeitam o período: mostram o que aparece ao clicar.
  // O histórico já vem do vencimento mais recente para o mais antigo.
  const noPeriodo = (historico?.cobrancas ?? []).filter((c) => passaNoPeriodo(c, periodo))
  const filtradas = noPeriodo.filter((c) => passaNaSituacao(c, filtro))
  const { paginacao: paginasHistorico, topo: topoHistorico } = usePaginacao<CobrancaDoHistorico, HTMLElement>(
    filtradas,
    { reiniciarCom: `${filtro}|${periodo?.de ?? ''}|${periodo?.ate ?? ''}` },
  )

  const buscarComprovanteAberto = useCallback(() => buscarComprovante(comprovanteDe ?? ''), [comprovanteDe])

  function pagar(cobranca: CobrancaDoHistorico) {
    setPagando(cobranca)
  }

  function fecharPagamento() {
    setPagando(null)
    // A lista só muda se algum pagamento caiu enquanto o modal estava aberto.
    if (pagouAlguma) {
      setPagouAlguma(false)
      recarregar()
    }
  }

  return (
    <AlunoLayout titulo="Pagamentos" subtitulo="Suas mensalidades e taxas. Pague com PIX ou boleto sem sair do Eduka.">
      {carregando && (
        <Estado tipo="carregando" className={styles.estado}>
          Carregando seus pagamentos…
        </Estado>
      )}

      {!carregando && erro && (
        <Estado tipo="erro" className={styles.estado} onTentarDeNovo={recarregar}>
          {erro}
        </Estado>
      )}

      {!carregando && !erro && historico && (
        <>
          {proxima ? (
            <ProximaMensalidade cobranca={proxima} onPagar={pagar} />
          ) : (
            cobrancas.length > 0 && (
              <Estado tipo="vazio" className={styles.estado} titulo="Tudo em dia!">
                Você não tem nenhuma cobrança em aberto.
              </Estado>
            )
          )}

          {cobrancas.length > 0 && (
            <StatCards rotulo="Resumo financeiro">
              <StatCard
                label="Total em aberto"
                value={formatarMoeda(historico.resumo.valorEmAberto)}
                descricao={plural(emAberto.length, '1 cobrança', `${emAberto.length} cobranças`)}
              />
              <StatCard
                label="Em atraso"
                value={formatarMoeda(historico.resumo.valorEmAtraso)}
                descricao={historico.resumo.quantidadeEmAtraso === 0 ? 'Nada vencido' : 'Já passou do vencimento'}
                alerta={historico.resumo.quantidadeEmAtraso > 0}
              />
              <StatCard
                label="Total pago"
                value={formatarMoeda(historico.resumo.valorPago)}
                descricao={plural(
                  historico.resumo.quantidadePaga,
                  '1 cobrança paga',
                  `${historico.resumo.quantidadePaga} cobranças pagas`,
                )}
              />
            </StatCards>
          )}

          {cobrancas.length === 0 && (
            <Estado tipo="vazio" className={styles.estado} titulo="Nenhuma cobrança por aqui.">
              Quando a escola lançar uma mensalidade ou taxa, ela aparece nesta tela.
            </Estado>
          )}

          {cobrancas.length > 0 && (
            <section ref={topoHistorico} className={styles.historico} aria-labelledby="titulo-historico">
              <h2 id="titulo-historico" className={styles.tituloSecao}>
                Histórico
              </h2>

              <BarraFiltros>
                <Opcoes
                  rotulo="Filtrar por situação"
                  opcoes={FILTROS.map((opcao) => ({
                    valor: opcao,
                    rotulo: ROTULOS_FILTRO[opcao],
                    quantidade: noPeriodo.filter((c) => passaNaSituacao(c, opcao)).length,
                  }))}
                  valor={filtro}
                  onChange={setFiltro}
                />
                <CampoPeriodo
                  valor={periodo}
                  onChange={setPeriodo}
                  placeholder="Período de vencimento"
                  // Mensalidades futuras também têm vencimento: o calendário vai até o fim do ano que vem.
                  max={`${Number(hojeIso().slice(0, 4)) + 1}-12-31`}
                  mesInicial={hojeIso()}
                  aria-pressed={periodo !== null}
                  className={`${f.controle} ${periodo ? f.controleAtivo : ''}`}
                />
                {periodo && <Button onClick={() => setPeriodo(null)}>Limpar período</Button>}
              </BarraFiltros>

              {filtradas.length === 0 ? (
                <Estado tipo="vazio" className={styles.estado}>
                  Nenhuma cobrança encontrada para estes filtros.
                </Estado>
              ) : (
                <>
                  <Moldura>
                    <Tabela larguraMinima={820}>
                      <thead>
                        <tr>
                          <th scope="col">Descrição</th>
                          <th scope="col">Vencimento</th>
                          <th scope="col" className={t.numero}>
                            Valor
                          </th>
                          <th scope="col">Situação</th>
                          <th scope="col">Pagamento</th>
                          <th scope="col" className={t.acoes}>
                            <span className={t.somenteLeitor}>Ações</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginasHistorico.itensDaPagina.map((c) => (
                          <tr key={c.id}>
                            <td className={t.principal}>
                              {c.descricao}
                              {c.turmaNome && <span className={t.subtexto}>{c.turmaNome}</span>}
                            </td>
                            <td data-rotulo="Vencimento" className={t.semQuebra}>
                              {formatarData(c.dataVencimento)}
                            </td>
                            <td data-rotulo="Valor" className={t.numero}>
                              {formatarMoeda(c.pagamento?.valorPago ?? c.valor)}
                            </td>
                            <td data-rotulo="Situação">
                              <Badge tone={TOM_STATUS[c.status]}>{ROTULOS_STATUS_COBRANCA_ALUNO[c.status]}</Badge>
                            </td>
                            <td data-rotulo="Pagamento" className={t.secundario}>
                              {descreverPagamento(c) ?? '—'}
                            </td>
                            <td className={t.acoes}>
                              <AcaoDaCobranca cobranca={c} onPagar={pagar} onVerComprovante={setComprovanteDe} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Tabela>
                  </Moldura>
                  <Paginacao paginacao={paginasHistorico} rotulo="Páginas do histórico" />
                </>
              )}
            </section>
          )}
        </>
      )}

      <IndicadorAjuda>Dúvida sobre uma cobrança, desconto ou pagamento? Veja como falar com a escola</IndicadorAjuda>

      {pagando && (
        <ModalPagamento
          cobranca={pagando}
          onPago={() => setPagouAlguma(true)}
          onFechar={fecharPagamento}
        />
      )}

      {comprovanteDe && <ModalComprovante buscar={buscarComprovanteAberto} onFechar={() => setComprovanteDe(null)} />}
    </AlunoLayout>
  )
}

type AcaoPagar = (cobranca: CobrancaDoHistorico) => void

/** O que dá para fazer com a cobrança: pagar, ver o comprovante ou nada. */
function AcaoDaCobranca({
  cobranca,
  onPagar,
  onVerComprovante,
}: {
  cobranca: CobrancaDoHistorico
  onPagar: AcaoPagar
  onVerComprovante: (comprovanteUrl: string) => void
}) {
  // Abre o modal, onde o aluno escolhe PIX ou boleto. O botão principal da tela é o da próxima cobrança.
  if (podePagar(cobranca.status)) {
    return (
      <Button
        size="sm"
        onClick={() => onPagar(cobranca)}
        aria-label={`Pagar ${cobranca.descricao} com PIX ou boleto`}
      >
        Pagar
      </Button>
    )
  }
  const comprovanteUrl = cobranca.pagamento?.comprovanteUrl
  if (comprovanteUrl) {
    return (
      <Button
        size="sm"
        onClick={() => onVerComprovante(comprovanteUrl)}
        aria-label={`Ver o comprovante de ${cobranca.descricao}`}
      >
        Ver comprovante
      </Button>
    )
  }
  // Baixa feita pela escola: o Eduka não tem comprovante para mostrar.
  return cobranca.status === 'PAGA' ? <span className={t.secundario}>Sem comprovante</span> : null
}
