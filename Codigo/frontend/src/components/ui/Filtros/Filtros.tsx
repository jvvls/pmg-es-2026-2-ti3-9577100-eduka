import type { ComponentProps, KeyboardEvent, ReactNode, Ref } from 'react'
import { Icon } from '../Icon/Icon'
import styles from './Filtros.module.css'

type BarraFiltrosProps = ComponentProps<'section'> & {
  /** Botão principal da tela (ex.: "Novo aluno"), encostado à direita. */
  acao?: ReactNode
}

/**
 * Linha de filtros acima de uma tabela, nesta ordem: CampoBusca, seletores,
 * Opcoes, "Limpar filtros" e a ação principal em `acao`. O Select e o
 * CampoPeriodo de dentro da barra usam as classes do módulo:
 * `className={f.controle} classNamePreenchido={f.controleAtivo}`.
 */
export function BarraFiltros({ acao, className, children, ...secao }: BarraFiltrosProps) {
  return (
    <section {...secao} className={[styles.barra, className].filter(Boolean).join(' ')}>
      {children}
      {acao && <div className={styles.acao}>{acao}</div>}
    </section>
  )
}

type CampoBuscaProps = {
  /** Nome do campo para o leitor de tela. */
  rotulo: string
  placeholder?: string
  valor: string
  onChange: (valor: string) => void
  inputRef?: Ref<HTMLInputElement>
  maxLength?: number
  onKeyDown?: (evento: KeyboardEvent<HTMLInputElement>) => void
  disabled?: boolean
  className?: string
}

/** Busca por texto, com a lupa: `<CampoBusca rotulo="Buscar aluno" valor={busca} onChange={setBusca} />`. */
export function CampoBusca({
  rotulo,
  placeholder,
  valor,
  onChange,
  inputRef,
  maxLength,
  onKeyDown,
  disabled,
  className,
}: CampoBuscaProps) {
  return (
    <label className={[styles.busca, className].filter(Boolean).join(' ')}>
      <Icon name="search" size={16} />
      <input
        ref={inputRef}
        type="search"
        aria-label={rotulo}
        placeholder={placeholder}
        value={valor}
        maxLength={maxLength}
        disabled={disabled}
        onChange={(evento) => onChange(evento.target.value)}
        onKeyDown={onKeyDown}
      />
    </label>
  )
}

export type Opcao<T extends string | number> = {
  valor: T
  rotulo: string
  /** Número depois do rótulo; entra no nome do botão ("Todas 12"). */
  quantidade?: number
  /** Linha pequena embaixo do rótulo (ex.: as datas do bimestre). */
  detalhe?: ReactNode
}

type OpcoesProps<T extends string | number> = {
  /** Lido pelo leitor de tela, ex.: "Filtrar por situação". */
  rotulo: string
  opcoes: readonly Opcao<T>[]
  /** Opção ativa; null quando nenhuma está (ex.: período escolhido à mão). */
  valor: T | null
  onChange: (valor: T) => void
  className?: string
  /**
   * Botão a mais no fim do grupo, com o próprio aria-pressed (ex.: um
   * CampoPeriodo "Personalizado"). Pega o visual das opções sozinho.
   */
  children?: ReactNode
}

/** Escolha única em botões colados, para filtros curtos, períodos e agrupamentos. */
export function Opcoes<T extends string | number>({
  rotulo,
  opcoes,
  valor,
  onChange,
  className,
  children,
}: OpcoesProps<T>) {
  return (
    <div className={[styles.opcoes, className].filter(Boolean).join(' ')} role="group" aria-label={rotulo}>
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          type="button"
          aria-pressed={opcao.valor === valor}
          onClick={() => onChange(opcao.valor)}
        >
          <span>
            {opcao.rotulo}
            {opcao.quantidade !== undefined && (
              <>
                {' '}
                <span className={styles.quantidade}>{opcao.quantidade}</span>
              </>
            )}
          </span>
          {opcao.detalhe && (
            <>
              {' '}
              <span className={styles.detalhe}>{opcao.detalhe}</span>
            </>
          )}
        </button>
      ))}
      {children}
    </div>
  )
}
