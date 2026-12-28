import type { ReactNode } from 'react'
import styles from './Abas.module.css'

export type Aba<T extends string> = {
  id: T
  rotulo: string
  /** Número depois do rótulo; entra no nome da aba ("Alunos da turma 12"). */
  quantidade?: number
}

type AbasProps<T extends string> = {
  /** Nome do conjunto para o leitor de tela (ex.: "Estrutura acadêmica"). */
  rotulo: string
  itens: readonly Aba<T>[]
  ativa: T
  onTrocar: (id: T) => void
  /** O id de cada aba é este prefixo mais o id dela; o painel aponta para ele em aria-labelledby. */
  prefixoId?: string
  /** Id do elemento com role="tabpanel", que fica na tela. */
  painelId: string
  /** Botão na ponta direita da faixa. */
  acao?: ReactNode
}

/**
 * Faixa de abas. O painel é da tela:
 * `<div role="tabpanel" id={painelId} aria-labelledby={`aba-${ativa}`}>`.
 */
export function Abas<T extends string>({
  rotulo,
  itens,
  ativa,
  onTrocar,
  prefixoId = 'aba-',
  painelId,
  acao,
}: AbasProps<T>) {
  return (
    <div className={styles.faixa}>
      <div className={styles.abas} role="tablist" aria-label={rotulo}>
        {itens.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${prefixoId}${item.id}`}
            aria-selected={item.id === ativa}
            aria-controls={painelId}
            className={styles.aba}
            onClick={() => onTrocar(item.id)}
          >
            {item.rotulo}
            {item.quantidade !== undefined && (
              <>
                {' '}
                <span className={styles.quantidade}>{item.quantidade}</span>
              </>
            )}
          </button>
        ))}
      </div>
      {acao && <div className={styles.acao}>{acao}</div>}
    </div>
  )
}
