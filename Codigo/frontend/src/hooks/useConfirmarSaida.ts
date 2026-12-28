import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router'
import { obterToken } from '../services/acesso/authService'

const EVENTO_SAIR_DA_CONTA = 'eduka:sair-da-conta'

/**
 * O "Sair" da conta: roda `sair` na hora ou, com algo por salvar na tela, só
 * depois da confirmação.
 */
export function pedirSaidaDaConta(sair: () => void) {
  const livre = window.dispatchEvent(new CustomEvent(EVENTO_SAIR_DA_CONTA, { cancelable: true, detail: sair }))
  if (livre) sair()
}

/**
 * Pede confirmação antes de perder o que não foi salvo: ao sair da tela ou da
 * conta, ao fechar a aba e nas trocas dentro da própria tela (passadas por
 * `trocar`).
 */
export function useConfirmarSaida() {
  const [pendente, setEstado] = useState(false)
  // O bloqueio lê daqui: vale na hora, sem esperar o próximo render.
  const pendenteAgora = useRef(false)
  const setPendente = useCallback((novo: boolean) => {
    pendenteAgora.current = novo
    setEstado(novo)
  }, [])
  // Sem sessão não bloqueia: o "Sair" já perguntou antes de apagá-la (abaixo),
  // e "Continuar editando" deixaria a tela sem sessão.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) =>
      pendenteAgora.current &&
      obterToken() !== null &&
      (currentLocation.pathname !== nextLocation.pathname ||
        // O voltar para a mesma tela com outra turma ou outro dia na URL também descarta.
        (historyAction === 'POP' && currentLocation.search !== nextLocation.search)),
  )
  const [aoDescartar, setAoDescartar] = useState<(() => void) | null>(null)

  useEffect(() => {
    if (!pendente) return
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [pendente])

  useEffect(() => {
    function aoSairDaConta(evento: Event) {
      if (!pendenteAgora.current) return
      evento.preventDefault()
      const sair = (evento as CustomEvent<() => void>).detail
      setAoDescartar(() => () => {
        setPendente(false)
        sair()
      })
    }
    window.addEventListener(EVENTO_SAIR_DA_CONTA, aoSairDaConta)
    return () => window.removeEventListener(EVENTO_SAIR_DA_CONTA, aoSairDaConta)
  }, [setPendente])

  function trocar(acao: () => void) {
    if (!pendente) return acao()
    setAoDescartar(() => () => {
      setPendente(false)
      acao()
    })
  }

  /** Já foi salvo: a navegação logo em seguida não pergunta nada. */
  function liberar() {
    pendenteAgora.current = false
  }

  function descartar() {
    if (blocker.state === 'blocked') blocker.proceed()
    else aoDescartar?.()
    setAoDescartar(null)
  }

  function continuarEditando() {
    if (blocker.state === 'blocked') blocker.reset()
    setAoDescartar(null)
  }

  return {
    setPendente,
    liberar,
    trocar,
    confirmando: blocker.state === 'blocked' || aoDescartar !== null,
    descartar,
    continuarEditando,
  }
}
