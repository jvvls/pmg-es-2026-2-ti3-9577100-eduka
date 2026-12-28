import { useMemo, useState, type ReactNode } from 'react'
import { descreverAcao, ROTULOS_PERFIL } from '../../../types/auditoria/auditoria'
import type { AcaoRecente, CobrancaDaSemana, MesFinanceiro, PagamentoRecente } from '../../../types/dashboard/dashboard'
import { ROTULOS_FORMA_PAGAMENTO, rotuloBaixaManual } from '../../../types/financeiro/pagamentoAluno'
import { formatarDiaMes, formatarMoeda, hojeIso } from '../../../utils/formatters'
import { useCarregamento } from '../../../hooks/useCarregamento'
import { usePaginasDoPainel } from '../../../hooks/usePaginacao'
import { obterMovimentoFinanceiro } from '../../../services/dashboard/dashboardService'
import { Aviso } from '../../ui/Aviso/Aviso'
import { Badge } from '../../ui/Badge/Badge'
import { Estado } from '../../ui/Estado/Estado'
import { Opcoes } from '../../ui/Filtros/Filtros'
import { ItemLista, Lista } from '../../ui/Lista/Lista'
import { formatarIso } from '../../formulario/CampoData/datas'
import { CampoPeriodo, type Periodo } from '../../formulario/CampoPeriodo/CampoPeriodo'
import { PaginasDoPainel, Painel, PainelVazio, TabelaComparativa } from '../../layout/Dashboard/Dashboard'
import { erroDoPeriodo, rotuladorDeMeses } from './textos'
import styles from './PainelFinanceiro.module.css'

// Blocos do resumo financeiro (GET /dashboard/financeiro), comuns ao Início do
// FINANCEIRO e ao do MASTER.

// Os instantes do backend mostrados no fuso da escola, como o "hoje" dele.
const DIA_E_HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

/** "27/10 às 14:32", no fuso da escola. */
function diaEHora(instante: string): string {
  return DIA_E_HORA.format(new Date(instante)).replace(', ', ' às ')
}

/**
 * Quando o pagamento entrou. A baixa manual com dia passado chega à
 * meia-noite, sem hora conhecida: aí só o dia ("27/10").
 */
function quandoFoiPago(instante: string): string {
  const [dia, hora] = diaEHora(instante).split(' às ')
  return hora === '00:00' ? dia : `${dia} às ${hora}`
}

/** Atalhos de período: os últimos meses, que o painel já trouxe; trocar entre eles não busca de novo. */
const PERIODOS = [3, 6, 12]
const PERIODO_INICIAL = 6

// Estável: o useCarregamento pede o valor inicial sempre igual.
const SEM_MESES: MesFinanceiro[] = []

/** Os últimos meses (atalho) ou um período escolhido no calendário. */
type FiltroDoMovimento = { tipo: 'meses'; meses: number } | { tipo: 'periodo'; periodo: Periodo }

/**
 * Tabela das cobranças pagas e despesas pagas por mês. Os atalhos mostram os
 * últimos 3, 6 ou 12 meses; "Personalizado" abre um calendário e busca o
 * período escolhido.
 */
export function EntrouESaiu({ meses }: { meses: MesFinanceiro[] }) {
  const [filtro, setFiltro] = useState<FiltroDoMovimento>({ tipo: 'meses', meses: PERIODO_INICIAL })
  const [erroPeriodo, setErroPeriodo] = useState<string | null>(null)
  const periodo = filtro.tipo === 'periodo' ? filtro.periodo : null

  const buscarPeriodo = useMemo(
    () => (periodo ? (signal: AbortSignal) => obterMovimentoFinanceiro(periodo, signal) : null),
    [periodo],
  )
  const doCalendario = useCarregamento(buscarPeriodo, SEM_MESES, 'Não foi possível carregar o período.')

  const doPeriodo = filtro.tipo === 'meses' ? meses.slice(-filtro.meses) : doCalendario.dados
  const entrou = doPeriodo.reduce((soma, mes) => soma + mes.entrou, 0)
  const saiu = doPeriodo.reduce((soma, mes) => soma + mes.saiu, 0)
  const saldo = entrou - saiu
  const rotularMes = rotuladorDeMeses(doPeriodo.map((mes) => mes.mes))

  const quando =
    filtro.tipo === 'meses'
      ? `nos últimos ${filtro.meses} meses`
      : filtro.periodo.de === filtro.periodo.ate
        ? `em ${formatarIso(filtro.periodo.de)}`
        : `de ${formatarIso(filtro.periodo.de)} a ${formatarIso(filtro.periodo.ate)}`

  function escolherPeriodo(escolhido: Periodo) {
    const erro = erroDoPeriodo(escolhido)
    setErroPeriodo(erro)
    if (!erro) setFiltro({ tipo: 'periodo', periodo: escolhido })
  }

  function escolherMeses(quantidade: number) {
    setErroPeriodo(null)
    setFiltro({ tipo: 'meses', meses: quantidade })
  }

  function conteudo() {
    if (periodo && doCalendario.carregando) {
      return <PainelVazio>Carregando o período…</PainelVazio>
    }
    if (periodo && doCalendario.erro) {
      return (
        <Estado tipo="erro" className={styles.estado} onTentarDeNovo={doCalendario.recarregar}>
          {doCalendario.erro}
        </Estado>
      )
    }
    if (entrou === 0 && saiu === 0) {
      return <PainelVazio>{`Nenhum dinheiro entrou ou saiu ${quando}.`}</PainelVazio>
    }
    return (
      <TabelaComparativa
        rotulo="Dinheiro que entrou e saiu por mês"
        colunaGrupo="Mês"
        series={['Entrou', 'Saiu']}
        formatar={formatarMoeda}
        resumo={[formatarMoeda(entrou), formatarMoeda(saiu)]}
        saldoDoPeriodo={
          <Badge tone={saldo < 0 ? 'danger' : 'success'}>
            Saldo {saldo < 0 ? '−' : '+'} {formatarMoeda(Math.abs(saldo))}
          </Badge>
        }
        grupos={doPeriodo.map((mes) => ({ ...rotularMes(mes.mes), valores: [mes.entrou, mes.saiu] }))}
      />
    )
  }

  return (
    <Painel
      titulo="Dinheiro que entrou e saiu"
      descricao={`Cobranças recebidas e despesas pagas ${quando}.`}
      acao={
        <Opcoes
          rotulo="Período do movimento"
          opcoes={PERIODOS.map((meses) => ({ valor: meses, rotulo: `${meses} meses` }))}
          valor={filtro.tipo === 'meses' ? filtro.meses : null}
          onChange={escolherMeses}
        >
          <CampoPeriodo
            valor={periodo}
            onChange={escolherPeriodo}
            placeholder="Personalizado"
            max={hojeIso()}
            aria-pressed={periodo !== null}
          />
        </Opcoes>
      }
    >
      {erroPeriodo && (
        <Aviso tom="erro" className={styles.avisoPeriodo}>
          {erroPeriodo}
        </Aviso>
      )}
      {conteudo()}
    </Painel>
  )
}

/** Aba do painel de vencimentos: as já vencidas ou as dos próximos dias. */
export type AbaVencimentos = 'EM_ATRASO' | 'SEMANA'

type VencemNaSemanaProps = {
  cobrancas: CobrancaDaSemana[]
  /**
   * Quantas cobranças estão em atraso na escola. O backend manda só as mais
   * antigas; com o total, a aba mostra o número certo e avisa o corte.
   */
  totalEmAtraso?: number
  /** Botão no canto do painel, de acordo com a aba aberta (ex.: ver a lista filtrada). */
  acao?: (aba: AbaVencimentos) => ReactNode
}

/**
 * Cobranças em atraso e as que vencem nos próximos dias, em duas abas, 5 por
 * página. Abre na de atraso quando há alguma.
 */
export function VencemNaSemana({ cobrancas, totalEmAtraso, acao }: VencemNaSemanaProps) {
  const hoje = hojeIso()
  const atrasadas = useMemo(() => cobrancas.filter((c) => c.status === 'EM_ATRASO'), [cobrancas])
  const daSemana = useMemo(() => cobrancas.filter((c) => c.status !== 'EM_ATRASO'), [cobrancas])
  const [escolhida, setEscolhida] = useState<AbaVencimentos | null>(null)
  const aba = escolhida ?? (atrasadas.length > 0 ? 'EM_ATRASO' : 'SEMANA')
  const lista = aba === 'EM_ATRASO' ? atrasadas : daSemana
  const paginacao = usePaginasDoPainel(lista, aba)
  const emAtraso = Math.max(totalEmAtraso ?? 0, atrasadas.length)
  const cortadas = aba === 'EM_ATRASO' && emAtraso > atrasadas.length

  return (
    <Painel
      titulo="Vencimentos"
      descricao={
        aba === 'EM_ATRASO'
          ? cortadas
            ? `As ${atrasadas.length} mais antigas de ${emAtraso} cobranças em atraso.`
            : 'Vencidas e ainda não pagas, a mais antiga primeiro.'
          : 'As que vencem de hoje até os próximos 6 dias.'
      }
      acao={acao?.(aba)}
    >
      <Opcoes<AbaVencimentos>
        className={styles.abas}
        rotulo="Quais vencimentos mostrar"
        opcoes={[
          { valor: 'EM_ATRASO', rotulo: `Em atraso (${emAtraso})` },
          { valor: 'SEMANA', rotulo: `Esta semana (${daSemana.length})` },
        ]}
        valor={aba}
        onChange={setEscolhida}
      />
      {lista.length === 0 ? (
        <PainelVazio>
          {aba === 'EM_ATRASO' ? 'Nenhuma cobrança em atraso.' : 'Nenhuma cobrança vence nos próximos dias.'}
        </PainelVazio>
      ) : (
        <Lista>
          {paginacao.itensDaPagina.map((cobranca) => (
            <ItemLista
              key={cobranca.id}
              // Para bater o olho na coluna; o leitor de tela já ouve a data no detalhe.
              inicio={<span aria-hidden="true">{formatarDiaMes(cobranca.dataVencimento)}</span>}
              titulo={cobranca.alunoNome ?? 'Aluno sem nome'}
              detalhe={
                <>
                  {cobranca.descricao} · vence {formatarDiaMes(cobranca.dataVencimento)}
                </>
              }
              fim={
                <>
                  <strong>{formatarMoeda(cobranca.valor)}</strong>
                  {cobranca.status === 'EM_ATRASO' ? (
                    <Badge tone="danger" icon="alert">
                      Em atraso
                    </Badge>
                  ) : cobranca.dataVencimento === hoje ? (
                    <Badge tone="warning">Vence hoje</Badge>
                  ) : (
                    <Badge tone="neutral">A vencer</Badge>
                  )}
                </>
              }
            />
          ))}
        </Lista>
      )}
      <PaginasDoPainel
        paginacao={paginacao}
        rotulo={aba === 'EM_ATRASO' ? 'Páginas das cobranças em atraso' : 'Páginas das cobranças da semana'}
      />
    </Painel>
  )
}

/** Pagamentos confirmados pelo Asaas e baixas manuais, mais recentes primeiro. */
export function UltimosPagamentos({ pagamentos }: { pagamentos: PagamentoRecente[] }) {
  const paginacao = usePaginasDoPainel(pagamentos)
  return (
    <Painel titulo="Últimos pagamentos" descricao="Confirmados pelo Asaas ou com baixa manual.">
      {pagamentos.length === 0 ? (
        <PainelVazio>Nenhum pagamento recebido ainda.</PainelVazio>
      ) : (
        <Lista>
          {paginacao.itensDaPagina.map((pagamento) => (
            <ItemLista
              key={pagamento.cobrancaId}
              titulo={pagamento.alunoNome ?? 'Aluno sem nome'}
              detalhe={
                <>
                  {pagamento.descricao} ·{' '}
                  {pagamento.forma
                    ? ROTULOS_FORMA_PAGAMENTO[pagamento.forma]
                    : rotuloBaixaManual('Baixa manual', pagamento.formaManual)}{' '}
                  · {quandoFoiPago(pagamento.pagoEm)}
                </>
              }
              fim={<strong>{formatarMoeda(pagamento.valor)}</strong>}
            />
          ))}
        </Lista>
      )}
      <PaginasDoPainel paginacao={paginacao} rotulo="Páginas dos últimos pagamentos" />
    </Painel>
  )
}

/** Operações recentes do log de auditoria, com quem fez e quando. */
export function UltimasAcoes({ acoes }: { acoes: AcaoRecente[] }) {
  const paginacao = usePaginasDoPainel(acoes)
  return (
    <Painel titulo="Últimas ações" descricao="O que foi feito no financeiro da escola, por quem e quando.">
      {acoes.length === 0 ? (
        <PainelVazio>Nenhuma ação registrada ainda.</PainelVazio>
      ) : (
        <Lista>
          {paginacao.itensDaPagina.map((acao, indice) => (
            <ItemLista
              key={`${acao.registroId}-${acao.dataHora}-${indice}`}
              titulo={
                <>
                  {acao.usuarioId === null ? 'Asaas' : (acao.usuarioNome ?? 'Usuário sem nome')}
                  {acao.perfil && <span className={styles.perfil}> · {ROTULOS_PERFIL[acao.perfil]}</span>}
                </>
              }
              detalhe={descreverAcao(acao.operacao, acao.entidade)}
              fim={<span className={styles.hora}>{diaEHora(acao.dataHora)}</span>}
            />
          ))}
        </Lista>
      )}
      <PaginasDoPainel paginacao={paginacao} rotulo="Páginas das últimas ações" />
    </Painel>
  )
}
