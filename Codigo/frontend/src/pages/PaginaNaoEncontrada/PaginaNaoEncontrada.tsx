import { Link } from 'react-router'
import { TelaAcesso } from '../../components/acesso/TelaAcesso/TelaAcesso'
import styles from '../AcessoSuspenso/AcessoSuspenso.module.css'

export function PaginaNaoEncontrada() {
  return (
    <TelaAcesso titulo="Página não encontrada" etiqueta="404" texto="O endereço acessado não existe ou foi movido.">
      <div className={styles.acoes}>
        <Link to="/" className={styles.link}>
          Voltar ao início
        </Link>
      </div>
    </TelaAcesso>
  )
}
