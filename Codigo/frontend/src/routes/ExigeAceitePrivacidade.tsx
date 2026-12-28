import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Button } from '../components/ui/Button/Button'
import { useSaidaPorSuspensao } from '../hooks/useSaidaPorSuspensao'
import { ApiError } from '../services/api'
import { limparSessao } from '../services/acesso/authService'
import { BotaoAjudaFlutuante } from '../components/ajuda/BotaoAjudaFlutuante/BotaoAjudaFlutuante'
import { buscarAvisoPrivacidade } from '../services/privacidade/privacidadeService'
import { aceiteConferido, registrarAceitePrivacidade, type EstadoAvisoPrivacidade } from './aceitePrivacidade'
import { paths } from './paths'
import styles from './ExigeAceitePrivacidade.module.css'

type Situacao = 'conferindo' | 'aceito' | 'pendente' | 'semSessao' | 'erro'

/**
 * Antes do painel de qualquer perfil, confere se o usuário aceitou o aviso de
 * privacidade em vigor (IU29). Quem não aceitou vai para a tela do aviso e
 * volta para onde ia depois de aceitar.
 */
export function ExigeAceitePrivacidade({ login, children }: { login: string; children: ReactNode }) {
  const location = useLocation()
  const [situacao, setSituacao] = useState<Situacao>(aceiteConferido() ? 'aceito' : 'conferindo')
  const [tentativa, setTentativa] = useState(0)
  // Recarregar a página com a escola já suspensa: a suspensão aparece aqui, antes do painel.
  const suspensa = useSaidaPorSuspensao()

  useEffect(() => {
    if (situacao !== 'conferindo') return
    const controller = new AbortController()
    buscarAvisoPrivacidade(controller.signal)
      .then((aviso) => {
        if (aviso.aceitoEm) registrarAceitePrivacidade()
        setSituacao(aviso.aceitoEm ? 'aceito' : 'pendente')
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted || suspensa.current) return
        // Token vencido: a sessão acabou, volta para o login da área.
        if (e instanceof ApiError && e.status === 401) {
          limparSessao()
          setSituacao('semSessao')
          return
        }
        setSituacao('erro')
      })
    return () => controller.abort()
  }, [situacao, tentativa, suspensa])

  if (situacao === 'aceito') return children
  if (situacao === 'semSessao') return <Navigate to={login} replace />
  if (situacao === 'pendente') {
    const voltarPara = `${location.pathname}${location.search}`
    return (
      <Navigate to={paths.avisoPrivacidade} replace state={{ voltarPara } satisfies EstadoAvisoPrivacidade} />
    )
  }
  if (situacao === 'erro') {
    function sair() {
      limparSessao()
      setSituacao('semSessao')
    }
    return (
      <div className={styles.mensagem} role="alert">
        <span>Não foi possível carregar o aviso de privacidade.</span>
        <Button
          size="sm"
          onClick={() => {
            setTentativa((t) => t + 1)
            setSituacao('conferindo')
          }}
        >
          Tentar novamente
        </Button>
        <Button size="sm" onClick={sair}>
          Sair
        </Button>
        <BotaoAjudaFlutuante tela="Aviso de privacidade" />
      </div>
    )
  }
  return (
    <div className={styles.mensagem} role="status">
      Carregando…
    </div>
  )
}
