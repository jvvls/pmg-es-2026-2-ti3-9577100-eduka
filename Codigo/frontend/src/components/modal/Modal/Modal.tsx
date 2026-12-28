import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { Button } from '../../ui/Button/Button'
import { useConfirmarSaida } from '../../../hooks/useConfirmarSaida'
import { Icon } from '../../ui/Icon/Icon'
import styles from './Modal.module.css'

const LARGURAS = { pequeno: styles.pequeno, medio: styles.medio, grande: styles.grande }

type ModalProps = {
  titulo: string
  /** Linha abaixo do título (ex.: código, situação). */
  subtitulo?: ReactNode
  /** pequeno: confirmações; medio: cadastros curtos; grande: formulários longos e detalhes. */
  tamanho?: keyof typeof LARGURAS
  /** Enquanto salva: o X e o Esc não fecham. */
  ocupado?: boolean
  /**
   * Há algo preenchido e não salvo (ver useAlterado): o X, o Esc e o `fechar`
   * do rodapé perguntam "Sair sem salvar?" antes de chamar `onFechar`.
   */
  alterado?: boolean
  onFechar: () => void
  /** Com onEnviar, o conteúdo vira um <form> e o botão submit do rodapé envia. */
  onEnviar?: (evento: FormEvent<HTMLFormElement>) => void
  /**
   * Botões do rodapé, da esquerda para a direita (o principal por último). Como
   * função, recebe o `fechar` do diálogo, para o Cancelar respeitar `alterado`.
   */
  rodape: ReactNode | ((fechar: () => void) => ReactNode)
  /** Para o formulário achar e focar o primeiro campo inválido. */
  dialogRef?: RefObject<HTMLDialogElement | null>
  children: ReactNode
}

/**
 * Casca de todos os diálogos: título, botão de fechar, corpo com rolagem
 * própria e rodapé. Montado só enquanto está aberto, então cada abertura começa
 * limpa. Ao fechar, o foco volta para quem abriu.
 */
export function Modal({
  titulo,
  subtitulo,
  tamanho = 'medio',
  ocupado = false,
  alterado = false,
  onFechar,
  onEnviar,
  rodape,
  dialogRef,
  children,
}: ModalProps) {
  const refInterno = useRef<HTMLDialogElement>(null)
  const ref = dialogRef ?? refInterno
  const tituloId = useId()
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const origem = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      // O <dialog> já saiu da página, e o navegador não devolve o foco sozinho.
      // Se a tela já levou o foco para outro lugar, ele fica lá.
      const semFoco = !document.activeElement || document.activeElement === document.body
      if (semFoco && origem instanceof HTMLElement && origem.isConnected) origem.focus()
    }
  }, [ref])

  // Ao salvar, o botão clicado trava e o navegador tira o foco dele. Se deu
  // erro, o diálogo continua: o foco volta para onde estava, e não para a página.
  const ultimoFoco = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const dialog = ref.current
    if (ocupado || !dialog || !ultimoFoco.current || dialog.contains(document.activeElement)) return
    ultimoFoco.current.focus()
  }, [ocupado, ref])

  function fechar() {
    if (ocupado) return
    if (alterado) setConfirmandoSaida(true)
    else onFechar()
  }

  const conteudo = (
    <>
      <header className={styles.header}>
        <div className={styles.cabecalho}>
          <h2 id={tituloId} className={styles.titulo}>
            {titulo}
          </h2>
          {subtitulo && <div className={styles.subtitulo}>{subtitulo}</div>}
        </div>
        <button type="button" className={styles.fechar} aria-label="Fechar" disabled={ocupado} onClick={fechar}>
          <Icon name="close" size={16} />
        </button>
      </header>

      <div className={styles.corpo}>{children}</div>

      <footer className={styles.rodape}>{typeof rodape === 'function' ? rodape(fechar) : rodape}</footer>
    </>
  )

  return (
    <>
      <dialog
        ref={ref}
        className={`${styles.dialog} ${LARGURAS[tamanho]}`}
        aria-labelledby={tituloId}
        onFocus={(e) => {
          ultimoFoco.current = e.target
        }}
        onKeyDown={(e) => {
          // Antes do navegador: em Escs seguidos, ele fecha sem perguntar, e até dois diálogos de uma vez.
          if (e.key !== 'Escape' || e.defaultPrevented) return
          e.preventDefault()
          fechar()
        }}
        onCancel={(e) => {
          e.preventDefault()
          fechar()
        }}
        onClose={(e) => {
          // O navegador fechou sem passar pelo onCancel (ex.: Esc repetido com o foco fora dos campos).
          if (e.currentTarget.open) return
          e.currentTarget.showModal()
          fechar()
        }}
      >
        {onEnviar ? (
          <form className={styles.conteudo} noValidate onSubmit={onEnviar}>
            {conteudo}
          </form>
        ) : (
          <div className={styles.conteudo}>{conteudo}</div>
        )}
      </dialog>
      {alterado && !ocupado && <GuardaDeNavegacao />}
      {confirmandoSaida && (
        <ConfirmarSaida onContinuar={() => setConfirmandoSaida(false)} onSair={onFechar}>
          O que você preencheu ainda não foi salvo e será perdido.
        </ConfirmarSaida>
      )}
    </>
  )
}

/** Diálogo com algo não salvo: o voltar do navegador e o fechar da aba também perguntam. */
function GuardaDeNavegacao() {
  const { setPendente, ...saida } = useConfirmarSaida()
  useEffect(() => setPendente(true), [setPendente])
  if (!saida.confirmando) return null
  return (
    <ConfirmarSaida onContinuar={saida.continuarEditando} onSair={saida.descartar}>
      O que você preencheu ainda não foi salvo e será perdido.
    </ConfirmarSaida>
  )
}

type ConfirmarSaidaProps = {
  onContinuar: () => void
  onSair: () => void
  /** O que se perde ao sair. */
  children: ReactNode
}

/** "Sair sem salvar?": a pergunta antes de perder o que foi preenchido. */
export function ConfirmarSaida({ onContinuar, onSair, children }: ConfirmarSaidaProps) {
  return (
    <Modal
      titulo="Sair sem salvar?"
      tamanho="pequeno"
      onFechar={onContinuar}
      rodape={
        <>
          <Button onClick={onContinuar}>Continuar editando</Button>
          <Button variant="danger" onClick={onSair}>
            Sair sem salvar
          </Button>
        </>
      }
    >
      <p>{children}</p>
    </Modal>
  )
}

/** Texto discreto no corpo do diálogo (ex.: "Carregando…"). */
export function ModalAviso({ children }: { children: ReactNode }) {
  return (
    <p className={styles.aviso} role="status">
      {children}
    </p>
  )
}

/**
 * Erro de carga ou de envio, em vermelho no corpo do diálogo. Ao surgir, rola
 * o corpo até ele: num formulário longo, ficaria fora da vista.
 */
export function ModalAlerta({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null)

  // Com chaves: há navegador em que scrollIntoView devolve uma Promise, e o React a usaria como limpeza.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <p ref={ref} className={styles.alerta} role="alert">
      {children}
    </p>
  )
}
