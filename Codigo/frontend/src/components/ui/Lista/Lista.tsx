import type { ReactNode } from 'react'
import styles from './Lista.module.css'

type ListaProps = {
  /** Nome da lista para o leitor de tela; dispensável dentro de uma seção já nomeada. */
  rotulo?: string
  className?: string
  /** Os ItemLista. */
  children: ReactNode
}

/** Linhas com divisor, sem moldura: vencimentos, pagamentos, ações, avaliações. */
export function Lista({ rotulo, className, children }: ListaProps) {
  return (
    <ul className={[styles.lista, className].filter(Boolean).join(' ')} aria-label={rotulo}>
      {children}
    </ul>
  )
}

type ItemListaProps = {
  /** Data em texto, "dd/mm", à esquerda. */
  inicio?: ReactNode
  titulo: ReactNode
  /** Segunda linha, embaixo do título. */
  detalhe?: ReactNode
  /** Encostado à direita: o valor (num <strong>) e a situação (Badge), um embaixo do outro. */
  fim?: ReactNode
  /** Botões da linha, depois do `fim`. */
  acao?: ReactNode
  className?: string
  /** Conteúdo a mais, embaixo do detalhe. */
  children?: ReactNode
}

/** Uma linha da Lista: `<ItemLista inicio="07/10" titulo="Ana" detalhe="Mensalidade" fim={…} />`. */
export function ItemLista({ inicio, titulo, detalhe, fim, acao, className, children }: ItemListaProps) {
  return (
    <li className={[styles.item, className].filter(Boolean).join(' ')}>
      {inicio && <span className={styles.inicio}>{inicio}</span>}
      <div className={styles.corpo}>
        <strong className={styles.titulo}>{titulo}</strong>
        {detalhe && <span className={styles.detalhe}>{detalhe}</span>}
        {children}
      </div>
      {fim && <div className={styles.fim}>{fim}</div>}
      {acao && <div className={styles.acao}>{acao}</div>}
    </li>
  )
}
