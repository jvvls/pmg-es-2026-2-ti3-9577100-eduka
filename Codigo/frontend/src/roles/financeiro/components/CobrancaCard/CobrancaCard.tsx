import type { ReactNode } from 'react'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Icon } from '../../../../components/ui/Icon/Icon'
import { NivelRisco } from '../../../../components/financeiro/RiscoAtraso/RiscoAtraso'
import { ROTULOS_STATUS_COBRANCA, type Cobranca, type StatusCobranca } from '../../../../types/financeiro/cobranca'
import type { RiscoAtraso } from '../../../../types/financeiro/riscoAtraso'
import { formatarDiaMes, formatarMoeda } from '../../../../utils/formatters'
import styles from './CobrancaCard.module.css'

type CobrancaCardProps = {
  cobranca: Cobranca
  aberta: boolean
  onAlternar: () => void
  /** Risco de atraso do aluno, mostrado com o motivo abaixo da descrição. */
  risco?: RiscoAtraso
  /** Detalhes mostrados abaixo da linha enquanto ela está aberta. */
  children?: ReactNode
}

function obterTomBadge(status: StatusCobranca): 'warning' | 'danger' | 'success' | 'neutral' {
  switch (status) {
    case 'PENDENTE':
      return 'warning'
    case 'EM_ATRASO':
      return 'danger'
    case 'PAGA':
      return 'success'
    case 'CANCELADA':
      return 'neutral'
  }
}

/** Linha da lista de cobranças; a seta abre os detalhes logo abaixo. */
export function CobrancaCard({ cobranca, aberta, onAlternar, risco, children }: CobrancaCardProps) {
  const idDetalhes = `cobranca-detalhes-${cobranca.id}`

  return (
    <article className={styles.item}>
      <button
        type="button"
        className={styles.cabecalho}
        onClick={onAlternar}
        aria-expanded={aberta}
        aria-controls={idDetalhes}
      >
        <span className={styles.aluno}>
          <span className={styles.nomeAluno}>{cobranca.alunoNome ?? 'Aluno sem nome'}</span>{' '}
          <span className={styles.descricao}>{cobranca.descricao}</span>
          {risco && (
            <span className={styles.risco}>
              <NivelRisco nivel={risco.nivel} />
              {/* Numa linha só; o motivo inteiro aparece no title. */}
              <span className={styles.motivoRisco} title={risco.motivo}>
                {risco.motivo}
              </span>
            </span>
          )}
        </span>

        <span className={styles.vencimento}>vence {formatarDiaMes(cobranca.dataVencimento)}</span>
        <span className={styles.valor}>{formatarMoeda(cobranca.valor)}</span>
        <span>
          {cobranca.pagaAposCancelamento ? (
            <Badge tone="warning" icon="alert">
              Paga após cancelar
            </Badge>
          ) : (
            <Badge tone={obterTomBadge(cobranca.status)}>
              {ROTULOS_STATUS_COBRANCA[cobranca.status]}
            </Badge>
          )}
        </span>
        <Icon name="chevronDown" size={18} className={`${styles.seta} ${aberta ? styles.setaAberta : ''}`} />
      </button>

      {aberta && (
        <div id={idDetalhes} className={styles.detalhes}>
          {children}
        </div>
      )}
    </article>
  )
}
