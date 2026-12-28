import type { ReactNode } from 'react'
import logoEduka from '../../../assets/eduka-logo.svg'
import { BotaoAjudaFlutuante } from '../../ajuda/BotaoAjudaFlutuante/BotaoAjudaFlutuante'
import styles from './TelaAcesso.module.css'

type TelaAcessoProps = {
  /** h1 da tela; os títulos de dentro (ex.: "Entrar") são h2. */
  titulo: string
  texto?: ReactNode
  /** Linha pequena acima do título (ex.: "Super Console"). */
  etiqueta?: string
  /** Frase no pé da tela, ao lado de "Ajuda" (ex.: a de acesso seguro). */
  rodape?: ReactNode
  /** Nome da tela no e-mail ao suporte; o padrão é o título. */
  tela?: string
  /** 720px em vez de 400px, para textos longos. */
  larga?: boolean
  children?: ReactNode
}

/**
 * Casca das telas fora do painel (logins, avisos, 404): uma coluna central com
 * a logo, o título, o conteúdo e a "Ajuda" no pé.
 */
export function TelaAcesso({ titulo, texto, etiqueta, rodape, tela, larga = false, children }: TelaAcessoProps) {
  return (
    <div className={`${styles.tela} ${larga ? styles.larga : ''}`}>
      <header className={styles.topo}>
        <img src={logoEduka} alt="eduka" height={34} className={styles.logo} />
        {etiqueta && <span className={styles.etiqueta}>{etiqueta}</span>}
        <h1 className={styles.titulo}>{titulo}</h1>
        {texto && <p className={styles.texto}>{texto}</p>}
      </header>
      <main className={styles.conteudo}>{children}</main>
      <footer className={styles.rodape}>
        {rodape && <span>{rodape}</span>}
        <BotaoAjudaFlutuante tela={tela ?? titulo} />
      </footer>
    </div>
  )
}
