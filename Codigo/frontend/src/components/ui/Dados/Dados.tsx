import type { ReactNode } from 'react'
import styles from './Dados.module.css'

export type Dado = {
  rotulo: string
  /** Vazio (null, undefined ou '') aparece como "—". */
  valor: ReactNode
  /** Ocupa a linha inteira (textos longos, listas). */
  largo?: boolean
}

type DadosProps = {
  /** Nome da lista para o leitor de tela; dispensável dentro de uma seção já nomeada. */
  rotulo?: string
  /** Colunas em tela larga; até 1180px no máximo 2, e no celular uma só. */
  colunas?: 2 | 3 | 4
  className?: string
  itens: Dado[]
}

const COLUNAS = { 2: styles.duas, 3: styles.tres, 4: styles.quatro }

function vazio(valor: ReactNode): boolean {
  return valor === null || valor === undefined || valor === ''
}

/**
 * Pares rótulo/valor de um cadastro, só leitura, sem moldura.
 * `<Dados colunas={3} itens={[{ rotulo: 'CPF', valor: cpf }]} />`
 */
export function Dados({ rotulo, colunas = 2, className, itens }: DadosProps) {
  return (
    <dl className={[styles.dados, COLUNAS[colunas], className].filter(Boolean).join(' ')} aria-label={rotulo}>
      {itens.map((item) => (
        <div key={item.rotulo} className={item.largo ? styles.largo : undefined}>
          <dt>{item.rotulo}</dt>
          <dd>{vazio(item.valor) ? '—' : item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}
