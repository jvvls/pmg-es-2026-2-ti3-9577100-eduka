import { useId, type ReactNode } from 'react'
import styles from './Formulario.module.css'

type SecaoFormularioProps = {
  titulo: string
  descricao?: ReactNode
  /** Os Campo, numa grade de 2 colunas (`largo` ocupa a linha inteira). */
  children: ReactNode
}

/**
 * Bloco de campos de um formulário de página, separado do seguinte por uma
 * linha. O <form> da tela leva a classe `formulario` do módulo (largura
 * máxima) ou define a própria.
 */
export function SecaoFormulario({ titulo, descricao, children }: SecaoFormularioProps) {
  const id = useId()
  return (
    <section className={styles.secao} aria-labelledby={id}>
      <header>
        <h2 id={id} className={styles.titulo}>
          {titulo}
        </h2>
        {descricao && <p className={styles.descricao}>{descricao}</p>}
      </header>
      <div className={styles.campos}>{children}</div>
    </section>
  )
}

/** Rodapé do formulário de página, com os botões à direita (o principal por último). */
export function AcoesFormulario({ children }: { children: ReactNode }) {
  return <div className={styles.acoes}>{children}</div>
}
