import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { limparSessao } from '../services/acesso/authService'
import { EVENTO_ESCOLA_SUSPENSA, rotaAcessoSuspenso } from '../services/api'

/**
 * A escola foi suspensa depois do login: qualquer requisição volta
 * ESCOLA_SUSPENSA. Encerra a sessão e mostra o aviso (IU04). O ref devolvido
 * diz se isso já aconteceu, para a tela não tratar o erro da mesma requisição.
 */
export function useSaidaPorSuspensao() {
  const navigate = useNavigate()
  const suspensa = useRef(false)

  useEffect(() => {
    function aoSuspender(evento: Event) {
      suspensa.current = true
      limparSessao()
      navigate(rotaAcessoSuspenso((evento as CustomEvent<string | null>).detail), { replace: true })
    }
    window.addEventListener(EVENTO_ESCOLA_SUSPENSA, aoSuspender)
    return () => window.removeEventListener(EVENTO_ESCOLA_SUSPENSA, aoSuspender)
  }, [navigate])

  return suspensa
}
