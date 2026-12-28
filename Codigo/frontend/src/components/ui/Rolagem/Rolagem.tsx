import { useEffect, useRef, type ReactNode } from 'react'
import styles from './Rolagem.module.css'

type RolagemProps = {
  children: ReactNode
  /** Classe da caixa de fora, que não rola. */
  className?: string
  /** Classe da área que rola: é ela que limita a altura (ex.: `max-height`). */
  classNameArea?: string
}

/**
 * Área com rolagem que avisa quando há conteúdo escondido: uma sombra leve no
 * lado que ainda tem o que mostrar. Os lados ficam em `data-mais` na caixa de
 * fora (ex.: "direita abaixo"), para quem usa ajustar o próprio sinal.
 */
export function Rolagem({ children, className, classNameArea }: RolagemProps) {
  const caixaRef = useRef<HTMLDivElement>(null)
  const areaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const caixa = caixaRef.current
    const area = areaRef.current
    if (!caixa || !area) return
    function atualizar() {
      if (!caixa || !area) return
      // 1px de folga: com zoom, as medidas da rolagem vêm quebradas.
      const lados = [
        area.scrollLeft > 1 && 'esquerda',
        area.scrollLeft + area.clientWidth < area.scrollWidth - 1 && 'direita',
        area.scrollTop > 1 && 'acima',
        area.scrollTop + area.clientHeight < area.scrollHeight - 1 && 'abaixo',
      ].filter(Boolean)
      caixa.dataset.mais = lados.join(' ')
    }
    atualizar()
    area.addEventListener('scroll', atualizar, { passive: true })
    // O jsdom dos testes não tem ResizeObserver.
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(atualizar)
    observador?.observe(area)
    for (const filho of area.children) observador?.observe(filho)
    return () => {
      area.removeEventListener('scroll', atualizar)
      observador?.disconnect()
    }
  }, [])

  return (
    <div ref={caixaRef} className={[styles.caixa, className].filter(Boolean).join(' ')}>
      <div ref={areaRef} className={[styles.area, classNameArea].filter(Boolean).join(' ')}>
        {children}
      </div>
    </div>
  )
}
