import { Badge } from '../../../../../components/ui/Badge/Badge'
import { Button } from '../../../../../components/ui/Button/Button'
import { Estado } from '../../../../../components/ui/Estado/Estado'
import { Paginacao } from '../../../../../components/ui/Paginacao/Paginacao'
import { Moldura, Tabela } from '../../../../../components/ui/Tabela/Tabela'
import t from '../../../../../components/ui/Tabela/Tabela.module.css'
import { usePaginacao } from '../../../../../hooks/usePaginacao'
import type { FaturaPlataforma, StatusFatura } from '../../../../../types/escola/faturaPlataforma'
import { formatarMoeda } from '../../../../../utils/formatters'
import { formatarData } from '../../../../../utils/formatacao'
import styles from './TabelaFaturasPlataforma.module.css'

const SITUACAO: Record<StatusFatura, { rotulo: string; tom: 'success' | 'danger' | 'neutral' | 'warning' }> = {
  PENDENTE: { rotulo: 'A pagar', tom: 'warning' },
  EM_ATRASO: { rotulo: 'Em atraso', tom: 'danger' },
  PAGA: { rotulo: 'Paga', tom: 'success' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'neutral' },
}

/** A referência já traz o mês quando lançada por aqui; nas antigas, ele vem da competência. */
function referencia(fatura: FaturaPlataforma): string {
  const [ano, mes] = fatura.competencia.split('-')
  return fatura.descricao.includes(ano) ? fatura.descricao : `${fatura.descricao} · ${mes}/${ano}`
}

type TabelaFaturasPlataformaProps = {
  faturas: FaturaPlataforma[]
  /** Volta à primeira página quando muda (o filtro da tela). */
  reiniciarCom: string
  selecionadaId: string | null
  onSelecionar: (id: string) => void
  onVerComprovante: (fatura: FaturaPlataforma) => void
}

/** Lista da IU24. Só a fatura que o backend libera para cancelar pode ser selecionada. */
export function TabelaFaturasPlataforma({
  faturas,
  reiniciarCom,
  selecionadaId,
  onSelecionar,
  onVerComprovante,
}: TabelaFaturasPlataformaProps) {
  const { paginacao, topo } = usePaginacao<FaturaPlataforma, HTMLElement>(faturas, { reiniciarCom })
  return (
    <>
      <Moldura ref={topo} aria-label="Faturas da plataforma">
        {faturas.length === 0 ? (
          <Estado tipo="vazio">Nenhuma fatura nesta situação.</Estado>
        ) : (
          <Tabela larguraMinima={600}>
            <thead>
              <tr>
                <th scope="col">Escola</th>
                <th scope="col">Vence</th>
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
              {paginacao.itensDaPagina.map((f) => (
                <tr key={f.id}>
                  <td className={t.principal}>
                    <div className={styles.selecao}>
                      <input
                        type="radio"
                        name="fatura-selecionada"
                        aria-label={`Selecionar fatura de ${f.escolaNome}, ${f.competencia}`}
                        disabled={!f.acoes.includes('CANCELAR')}
                        checked={selecionadaId === f.id}
                        onChange={() => onSelecionar(f.id)}
                      />
                      <div>
                        {f.escolaNome}
                        <span className={t.subtexto}>{referencia(f)}</span>
                      </div>
                    </div>
                  </td>
                  <td className={t.semQuebra} data-rotulo="Vence">
                    {formatarData(f.dataVencimento)}
                  </td>
                  <td className={t.numero} data-rotulo="Valor">
                    {formatarMoeda(f.pagamento?.valorPago ?? f.valor)}
                  </td>
                  <td data-rotulo="Situação">
                    <Badge tone={SITUACAO[f.status].tom}>{SITUACAO[f.status].rotulo}</Badge>
                  </td>
                  <td className={t.acoes}>
                    {f.acoes.includes('VER_COMPROVANTE') && (
                      <Button size="sm" variant="outline" icon="eye" onClick={() => onVerComprovante(f)}>
                        Comprovante
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Moldura>
      <Paginacao paginacao={paginacao} rotulo="Páginas das faturas" />
    </>
  )
}
