import type { ComponentProps } from 'react'
import styles from './Aviso.module.css'

type AvisoProps = ComponentProps<'p'> & {
  tom: 'sucesso' | 'erro' | 'atencao' | 'info'
}

const PAPEL = { sucesso: 'status', erro: 'alert', atencao: undefined, info: undefined }

/**
 * Mensagem numa faixa colorida: o resultado de uma ação ou um alerta da tela.
 * O leitor de tela anuncia sucesso (status) e erro (alert) sozinho.
 * `<Aviso tom="sucesso">Aluno cadastrado.</Aviso>`
 */
export function Aviso({ tom, className, children, ...paragrafo }: AvisoProps) {
  return (
    <p role={PAPEL[tom]} {...paragrafo} className={[styles.aviso, styles[tom], className].filter(Boolean).join(' ')}>
      {children}
    </p>
  )
}
