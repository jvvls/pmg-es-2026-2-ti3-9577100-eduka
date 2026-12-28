import type { ReactNode } from 'react'
import type { EstadoPaginacao } from '../../../hooks/usePaginacao'
import { Button } from '../../ui/Button/Button'
import { Dica } from '../../ui/Dica/Dica'
import { Estado } from '../../ui/Estado/Estado'
import type { IconName } from '../../ui/Icon/Icon'
import { Moldura, Tabela } from '../../ui/Tabela/Tabela'
import t from '../../ui/Tabela/Tabela.module.css'
import styles from './Dashboard.module.css'

// Peças comuns das telas de "Início" (dashboard) de cada perfil.

/** Painéis lado a lado; empilham em tela estreita. */
export function Colunas({ children }: { children: ReactNode }) {
  return <div className={styles.colunas}>{children}</div>
}

/** Blocos empilhados numa das Colunas. */
export function Pilha({ children }: { children: ReactNode }) {
  return <div className={styles.pilha}>{children}</div>
}

type PainelProps = {
  /** Para um link levar direto a esta seção (ex.: #meu-horario). */
  id?: string
  titulo: string
  descricao?: ReactNode
  /** Botão ou link no canto do cabeçalho. */
  acao?: ReactNode
  children: ReactNode
}

/** Seção da página com título, sem moldura: o conteúdo traz a própria (Moldura) ou divisórias (Lista, Linhas). */
export function Painel({ id, titulo, descricao, acao, children }: PainelProps) {
  return (
    <section id={id} className={styles.painel} aria-label={titulo} tabIndex={id ? -1 : undefined}>
      <header className={styles.cabecalho}>
        <div>
          <h2 className={styles.titulo}>{titulo}</h2>
          {descricao && <p className={styles.descricao}>{descricao}</p>}
        </div>
        {acao}
      </header>
      {children}
    </section>
  )
}

type MedidorProps = {
  valor: number
  maximo: number
  /** Lido pelo leitor de tela, ex.: "Ocupação da turma 1A". */
  rotulo: string
  /** Vermelho para o que pede atenção (ex.: turma lotada). */
  alerta?: boolean
  /** O texto mostrado e lido como valor; o padrão mostra "12/30" e lê "12 de 30". */
  textoDoValor?: string
}

/** Proporção em texto (ocupação de vagas, parte de um total): não repita o mesmo número ao lado. */
export function Medidor({ valor, maximo, rotulo, alerta = false, textoDoValor }: MedidorProps) {
  return (
    <span
      className={`${styles.medidor} ${alerta ? styles.medidorAlerta : ''}`}
      role="meter"
      aria-label={rotulo}
      aria-valuemin={0}
      // O meter não aceita valor maior que o teto (ex.: turma com mais alunos que vagas).
      aria-valuemax={Math.max(maximo, valor)}
      aria-valuenow={valor}
      aria-valuetext={textoDoValor ?? `${valor} de ${maximo}`}
    >
      {textoDoValor ?? `${valor}/${maximo}`}
    </span>
  )
}

export type Atalho = {
  rotulo: string
  icon: IconName
  /** Sem ação, o atalho ainda não tem tela e aparece desabilitado ("Em breve"). */
  onClick?: () => void
}

/** Os atalhos do dia: uma linha de botões com o mesmo peso. */
export function Atalhos({ titulo, itens }: { titulo: string; itens: Atalho[] }) {
  return (
    <section aria-label={titulo}>
      <h2 className={styles.titulo}>{titulo}</h2>
      <div className={styles.atalhos}>
        {itens.map((item) => (
          <Dica key={item.rotulo} texto={item.onClick ? null : 'Em breve'}>
            <Button icon={item.icon} disabled={!item.onClick} onClick={item.onClick}>
              <span>{item.rotulo}</span>
            </Button>
          </Dica>
        ))}
      </div>
    </section>
  )
}

export type GrupoComparado = {
  rotulo: string
  /** Um valor por série, na ordem das séries. */
  valores: number[]
  /** Rótulo completo, mostrado na linha (ex.: "outubro de 2026"); o padrão é o rótulo. */
  titulo?: string
  /** Saldo do grupo; se algum tiver, a tabela ganha a coluna "Saldo". */
  saldo?: number
}

type TabelaComparativaProps = {
  /** Nome da tabela para o leitor de tela. */
  rotulo: string
  /** Título da primeira coluna (ex.: "Mês"). */
  colunaGrupo: string
  /** Títulos das colunas de valor (ex.: "Entrou" e "Saiu"). */
  series: string[]
  grupos: GrupoComparado[]
  formatar: (valor: number) => string
  /** Total de cada série, já formatado, na linha "Total"; sem ele, não há a linha. */
  resumo?: string[]
  /** Fica acima da tabela, à direita (ex.: o Badge com o saldo do período). */
  saldoDoPeriodo?: ReactNode
}

function comInicialMaiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Valores lado a lado por grupo (ex.: entrou e saiu em cada mês), com o total no pé. */
export function TabelaComparativa({
  rotulo,
  colunaGrupo,
  series,
  grupos,
  formatar,
  resumo,
  saldoDoPeriodo,
}: TabelaComparativaProps) {
  const mostrarSaldos = grupos.some((grupo) => grupo.saldo !== undefined)

  function celulaDeSaldo(saldo: number) {
    return (
      <td className={`${t.numero} ${saldo < 0 ? styles.negativo : ''}`} data-rotulo="Saldo">
        {formatar(saldo)}
      </td>
    )
  }

  return (
    <div className={styles.comparativa}>
      {saldoDoPeriodo && <div className={styles.saldoDoPeriodo}>{saldoDoPeriodo}</div>}
      <Moldura>
        <Tabela rotulo={rotulo} larguraMinima={mostrarSaldos ? 520 : 420}>
          <thead>
            <tr>
              <th scope="col">{colunaGrupo}</th>
              {series.map((serie) => (
                <th key={serie} scope="col" className={t.numero}>
                  {serie}
                </th>
              ))}
              {mostrarSaldos && (
                <th scope="col" className={t.numero}>
                  Saldo
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {grupos.map((grupo) => (
              <tr key={grupo.titulo ?? grupo.rotulo}>
                <th scope="row">{comInicialMaiuscula(grupo.titulo ?? grupo.rotulo)}</th>
                {grupo.valores.map((valor, indice) => (
                  <td key={series[indice]} className={t.numero} data-rotulo={series[indice]}>
                    {formatar(valor)}
                  </td>
                ))}
                {mostrarSaldos && (grupo.saldo === undefined ? <td data-rotulo="Saldo">—</td> : celulaDeSaldo(grupo.saldo))}
              </tr>
            ))}
          </tbody>
          {resumo && (
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {series.map((serie, indice) => (
                  <td key={serie} className={t.numero} data-rotulo={serie}>
                    {resumo[indice]}
                  </td>
                ))}
                {mostrarSaldos && celulaDeSaldo(grupos.reduce((soma, grupo) => soma + (grupo.saldo ?? 0), 0))}
              </tr>
            </tfoot>
          )}
        </Tabela>
      </Moldura>
    </div>
  )
}

/** Lista de pares rótulo/valor, um por linha: rótulo à esquerda, valor à direita. */
export function Linhas({ itens }: { itens: { rotulo: string; valor: ReactNode }[] }) {
  return (
    <dl className={styles.linhas}>
      {itens.map((item) => (
        <div key={item.rotulo} className={styles.linha}>
          <dt>{item.rotulo}</dt>
          <dd>{item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}

type Numero = {
  rotulo: string
  valor: ReactNode
  /** Texto pequeno ao lado do valor, ex.: "de 5 turmas". */
  detalhe?: string
}

/** As mesmas Linhas em duas colunas, para resumir muitos números num painel só. */
export function Numeros({ itens }: { itens: Numero[] }) {
  return (
    <dl className={`${styles.linhas} ${styles.duasColunas}`}>
      {itens.map((item) => (
        <div key={item.rotulo} className={styles.linha}>
          <dt>{item.rotulo}</dt>
          <dd>
            {item.valor}
            {item.detalhe && (
              <>
                {' '}
                <span className={styles.numeroDetalhe}>{item.detalhe}</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

type PaginasDoPainelProps = {
  paginacao: EstadoPaginacao<unknown>
  /** Rótulo acessível da navegação, ex.: "Páginas das últimas ações". */
  rotulo: string
}

/**
 * Paginação curta, no pé de um Painel: "1–5 de 12" e as setas. Some quando
 * a lista cabe numa página.
 */
export function PaginasDoPainel({ paginacao, rotulo }: PaginasDoPainelProps) {
  const { pagina, totalPaginas, inicio, itensDaPagina, total, irPara } = paginacao
  if (totalPaginas <= 1) return null
  return (
    <nav className={styles.paginas} aria-label={rotulo}>
      <span>
        {inicio + 1}–{inicio + itensDaPagina.length} de {total}
      </span>
      <div className={styles.paginasBotoes}>
        <Button
          size="sm"
          icon="chevronLeft"
          aria-label="Página anterior"
          disabled={pagina === 1}
          onClick={() => irPara(pagina - 1)}
        />
        <span aria-live="polite">
          {pagina} de {totalPaginas}
        </span>
        <Button
          size="sm"
          icon="chevronRight"
          aria-label="Próxima página"
          disabled={pagina === totalPaginas}
          onClick={() => irPara(pagina + 1)}
        />
      </div>
    </nav>
  )
}

/** Texto de "nada por aqui" dentro de um Painel. */
export function PainelVazio({ children }: { children: ReactNode }) {
  return <p className={styles.vazio}>{children}</p>
}

type EstadoDashboardProps = {
  carregando: boolean
  erro: string | null
  onTentarDeNovo: () => void
}

/** Carregando ou erro do dashboard inteiro; nada quando os dados chegaram. */
export function EstadoDashboard({ carregando, erro, onTentarDeNovo }: EstadoDashboardProps) {
  if (carregando) {
    return (
      <Estado tipo="carregando" className={styles.estado}>
        Carregando o resumo…
      </Estado>
    )
  }
  if (!erro) return null
  return (
    <Estado tipo="erro" className={styles.estado} onTentarDeNovo={onTentarDeNovo}>
      {erro}
    </Estado>
  )
}
