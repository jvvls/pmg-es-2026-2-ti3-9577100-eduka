import { Link, useSearchParams } from 'react-router'
import { TelaAcesso } from '../../components/acesso/TelaAcesso/TelaAcesso'
import { Icon } from '../../components/ui/Icon/Icon'
import { EMAIL_SUPORTE } from '../../config/suporte'
import { paths } from '../../routes/paths'
import styles from './AcessoSuspenso.module.css'

/**
 * Aviso de suspensão (IU04): o login de quem é de uma escola suspensa cai
 * aqui em vez de entrar no painel, e quem já estava logado vem para cá na
 * primeira requisição depois da suspensão. `?motivo=FATURA_EM_ATRASO` explica
 * que foi a fatura do Eduka em atraso.
 */
export function AcessoSuspenso() {
  const [params] = useSearchParams()
  const porFatura = params.get('motivo') === 'FATURA_EM_ATRASO'

  return (
    <TelaAcesso titulo="Acesso temporariamente indisponível" tela="Acesso suspenso">
      <p className={styles.texto}>
        {porFatura
          ? 'O acesso da sua escola ao Eduka foi suspenso porque uma fatura do Eduka está em atraso. A gestão da escola recebeu o aviso por e-mail. Para reativar, a gestão deve falar com o nosso suporte.'
          : 'A assinatura da sua escola está suspensa. Fale com a administração da escola ou com o nosso suporte.'}
      </p>
      <div className={styles.acoes}>
        <Link to={paths.login} className={styles.link}>
          Voltar para o login
        </Link>
        <a
          className={styles.suporte}
          href={`mailto:${EMAIL_SUPORTE}?subject=${encodeURIComponent('Acesso suspenso no Eduka')}`}
        >
          <Icon name="mail" size={16} />
          Falar com o suporte técnico
        </a>
      </div>
    </TelaAcesso>
  )
}
