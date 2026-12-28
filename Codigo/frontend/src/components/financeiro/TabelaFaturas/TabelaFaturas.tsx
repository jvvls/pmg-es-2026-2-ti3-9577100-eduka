import type { ReactNode, Ref } from 'react'
import type { EstadoPaginacao } from '../../../hooks/usePaginacao'
import { formatarData } from '../../../utils/formatacao'
import { ROTULOS_STATUS_FATURA, type FaturaPlataforma, type StatusFatura } from '../../../types/escola/faturaPlataforma'
import { ROTULOS_FORMA_PAGAMENTO } from '../../../types/financeiro/pagamentoAluno'
import { formatarMoeda } from '../../../utils/formatters'
import { Badge } from '../../ui/Badge/Badge'
import { Estado } from '../../ui/Estado/Estado'
import { Paginacao } from '../../ui/Paginacao/Paginacao'
import { Moldura, Tabela } from '../../ui/Tabela/Tabela'
import t from '../../ui/Tabela/Tabela.module.css'

const TOM_STATUS: Record<StatusFatura, 'success' | 'danger' | 'neutral' | 'warning'> = {
  PENDENTE: 'warning',
  EM_ATRASO: 'danger',
  PAGA: 'success',
  CANCELADA: 'neutral',
}

/** "2026-11" -> "11/2026". */
function formatarCompetencia(competencia: string): string {
  const [ano, mes] = competencia.split('-')
  return ano && mes ? `${mes}/${ano}` : competencia
}

function descreverSituacao(fatura: FaturaPlataforma): string | null {
  if (fatura.pagamento) {
    return `${ROTULOS_FORMA_PAGAMENTO[fatura.pagamento.forma]} em ${formatarData(fatura.pagamento.dataPagamento)}`
  }
  return fatura.situacaoPagamento === 'PROCESSANDO' ? 'Gerando o pagamento…' : null
}

type TabelaFaturasProps = {
  /**
   * As faturas já paginadas: do usePaginacao (lista carregada inteira) ou do
   * useListaPaginada (página do backend).
   */
  paginacao: EstadoPaginacao<FaturaPlataforma>
  /** Recebe o topo da tabela, para onde a troca de página rola. */
  topo: Ref<HTMLElement>
  /** Outra página a caminho do backend: a atual fica e a navegação espera. */
  atualizando?: boolean
  /** Texto quando não há fatura. */
  vazio: string
  /** Botões da linha, a partir das `acoes` que o backend liberou. */
  acoes: (fatura: FaturaPlataforma) => ReactNode
  /** Coluna da escola, para a lista de todas as escolas (IU24). */
  mostrarEscola?: boolean
}

/** Faturas da plataforma (Fluxo A), da competência mais recente para a mais antiga. */
export function TabelaFaturas({
  paginacao,
  topo,
  atualizando = false,
  vazio,
  acoes,
  mostrarEscola = false,
}: TabelaFaturasProps) {
  return (
    <>
      <Moldura ref={topo} aria-label="Faturas da plataforma" aria-busy={atualizando}>
        {paginacao.total === 0 ? (
          <Estado tipo="vazio">{vazio}</Estado>
        ) : (
          <Tabela>
            <thead>
              <tr>
                {mostrarEscola && <th scope="col">Escola</th>}
                <th scope="col">Competência</th>
                <th scope="col">Vencimento</th>
                <th scope="col" className={t.numero}>
                  Valor
                </th>
                <th scope="col">Situação</th>
                <th scope="col" className={t.acoes}>
                  <span className={t.somenteLeitor}>Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginacao.itensDaPagina.map((f) => {
                const situacao = descreverSituacao(f)
                return (
                  <tr key={f.id}>
                    {mostrarEscola && <td className={t.principal}>{f.escolaNome}</td>}
                    <td className={t.principal} data-rotulo={mostrarEscola ? 'Competência' : undefined}>
                      {formatarCompetencia(f.competencia)}
                      <span className={t.subtexto}>{f.descricao}</span>
                    </td>
                    <td className={t.semQuebra} data-rotulo="Vencimento">
                      {formatarData(f.dataVencimento)}
                    </td>
                    <td className={t.numero} data-rotulo="Valor">
                      {formatarMoeda(f.pagamento?.valorPago ?? f.valor)}
                    </td>
                    <td data-rotulo="Situação">
                      <Badge tone={TOM_STATUS[f.status]}>{ROTULOS_STATUS_FATURA[f.status]}</Badge>
                      {situacao && <span className={t.subtexto}>{situacao}</span>}
                    </td>
                    <td className={t.acoes}>{acoes(f)}</td>
                  </tr>
                )
              })}
            </tbody>
          </Tabela>
        )}
      </Moldura>
      <Paginacao paginacao={paginacao} rotulo="Páginas das faturas" carregando={atualizando} />
    </>
  )
}
