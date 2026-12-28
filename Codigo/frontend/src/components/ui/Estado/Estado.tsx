import type { ReactNode } from 'react'
import { Button } from '../Button/Button'
import styles from './Estado.module.css'

type EstadoProps = {
  className?: string
  children?: ReactNode
} & (
  | { tipo: 'carregando' }
  /** Sem onTentarDeNovo, só o texto do erro. */
  | { tipo: 'erro'; onTentarDeNovo?: () => void }
  | { tipo: 'vazio'; titulo?: ReactNode; acao?: ReactNode }
)

/**
 * O que aparece no lugar dos dados: carregando, erro ou nada por aqui. Vai
 * dentro da Moldura da tabela, ou solto na tela.
 * `<Estado tipo="erro" onTentarDeNovo={recarregar}>{erro}</Estado>`
 */
export function Estado(props: EstadoProps) {
  const classes = [styles.estado, props.className].filter(Boolean).join(' ')

  if (props.tipo === 'carregando') {
    return (
      <div className={classes} role="status">
        {props.children}
      </div>
    )
  }

  if (props.tipo === 'erro') {
    return (
      <div className={classes}>
        <span role="alert">{props.children}</span>
        {props.onTentarDeNovo && (
          <Button size="sm" onClick={props.onTentarDeNovo}>
            Tentar novamente
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={classes}>
      <div className={styles.texto}>
        {props.titulo && <strong>{props.titulo}</strong>}
        {props.children && <span>{props.children}</span>}
      </div>
      {props.acao}
    </div>
  )
}
