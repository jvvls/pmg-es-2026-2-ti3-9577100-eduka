import type { ComponentProps, CSSProperties, ReactNode } from 'react'
import { Rolagem } from '../Rolagem/Rolagem'
import styles from './Tabela.module.css'

type TabelaProps = Omit<ComponentProps<'table'>, 'aria-label'> & {
  /** Nome da tabela para o leitor de tela; dispensável se houver legenda ou a Moldura já tiver aria-label. */
  rotulo?: string
  /** <caption> só para o leitor de tela. */
  legenda?: string
  /** Largura (px) abaixo da qual a tabela rola dentro da moldura; no celular ela vira blocos. */
  larguraMinima?: number
  /** <thead>, <tbody> e <tfoot>. */
  children: ReactNode
}

/**
 * Tabela padrão das listagens, sempre dentro de uma Moldura. As classes das
 * células vêm do módulo: `import t from '…/ui/Tabela/Tabela.module.css'`
 * (principal, subtexto, secundario, textoLongo, numero, semQuebra, acoes,
 * inativa, selecionada, somenteLeitor). Sem espaço, ela rola para o lado com a
 * coluna de ações parada e uma sombra onde há mais colunas. Até 640px cada
 * linha vira um bloco: todo `td` que não for principal nem acoes precisa de
 * `data-rotulo`.
 */
export function Tabela({ rotulo, legenda, larguraMinima = 640, className, style, children, ...tabela }: TabelaProps) {
  return (
    <Rolagem className={styles.caixa} classNameArea={styles.rolagem}>
      <table
        {...tabela}
        aria-label={rotulo}
        className={[styles.tabela, className].filter(Boolean).join(' ')}
        style={{ ...style, '--largura-minima': `${larguraMinima}px` } as CSSProperties}
      >
        {legenda && <caption className={styles.somenteLeitor}>{legenda}</caption>}
        {children}
      </table>
    </Rolagem>
  )
}

/**
 * Borda em volta de dado tabular (tabela, lista de linhas, formulário de
 * página). É uma <section>: aceita ref (topo da paginação) e aria-*. Nunca
 * coloque uma moldura dentro de outra.
 */
export function Moldura({ className, children, ...secao }: ComponentProps<'section'>) {
  return (
    <section {...secao} className={[styles.moldura, className].filter(Boolean).join(' ')}>
      {children}
    </section>
  )
}
