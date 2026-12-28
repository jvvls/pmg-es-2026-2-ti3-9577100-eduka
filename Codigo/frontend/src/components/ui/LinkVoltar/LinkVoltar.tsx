import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { Icon } from '../Icon/Icon'
import styles from './LinkVoltar.module.css'

type LinkVoltarProps = {
  to: LinkProps['to']
  onClick?: LinkProps['onClick']
  children: ReactNode
}

/** Link de volta de uma subtela, para o `voltar` do layout: `<LinkVoltar to={paths.x}>Voltar para as escolas</LinkVoltar>`. */
export function LinkVoltar({ to, onClick, children }: LinkVoltarProps) {
  return (
    <Link to={to} onClick={onClick} className={styles.voltar}>
      <Icon name="arrowLeft" size={16} />
      {children}
    </Link>
  )
}
