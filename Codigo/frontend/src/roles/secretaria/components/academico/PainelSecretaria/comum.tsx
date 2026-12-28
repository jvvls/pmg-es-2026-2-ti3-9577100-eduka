import { Children, cloneElement, isValidElement, type ReactNode, type Ref } from 'react'
import { Aviso } from '../../../../../components/ui/Aviso/Aviso'
import { Button } from '../../../../../components/ui/Button/Button'
import { Estado } from '../../../../../components/ui/Estado/Estado'
import { Moldura, Tabela as TabelaPadrao } from '../../../../../components/ui/Tabela/Tabela'
import t from '../../../../../components/ui/Tabela/Tabela.module.css'
import { Paginacao } from '../../../../../components/ui/Paginacao/Paginacao'
import { usePaginacao, type PaginaDoBackend, type useListaPaginada } from '../../../../../hooks/usePaginacao'
import { MenuBotao, type ItemMenu } from '../../../../../components/ui/MenuBotao/MenuBotao'
import styles from './PainelSecretaria.module.css'

type CabecalhoAbaProps = {
  titulo: string
  rotuloNovo: string
  onNovo: () => void
  sucesso: string | null
}

/** Título da aba, botão de cadastro e o aviso do último cadastro feito. */
export function CabecalhoAba({ titulo, rotuloNovo, onNovo, sucesso }: CabecalhoAbaProps) {
  return (
    <>
      <div className={styles.toolbar}>
        <h2 className={styles.tituloAba}>{titulo}</h2>
        <Button variant="primary" icon="plus" onClick={onNovo}>
          {rotuloNovo}
        </Button>
      </div>
      {sucesso && <Aviso tom="sucesso">{sucesso}</Aviso>}
    </>
  )
}

type TabelaProps = {
  colunas: string[]
  vazio: string
  /** Linhas (<tr>); a tabela mostra `vazio` quando não há nenhuma. */
  linhas: ReactNode[]
  /** Rótulo acessível da paginação, ex.: "Páginas dos cursos". */
  rotuloPaginacao?: string
  /** Quando muda (filtro, turma), a tabela volta para a primeira página. */
  reiniciarCom?: string | number
  /** Classe extra do card, para quem precisa ajustar a tabela (ex.: sem largura mínima). */
  className?: string
  /** Largura (px) abaixo da qual a tabela rola; aumente quando há muitas colunas. */
  larguraMinima?: number
}

/** Dá a cada célula o nome da coluna (data-rotulo), que no celular aparece em cima do dado. */
function comRotulos(linha: ReactNode, colunas: string[]): ReactNode {
  if (!isValidElement<{ children?: ReactNode }>(linha)) return linha
  return cloneElement(
    linha,
    undefined,
    Children.toArray(linha.props.children).map((celula, indice) =>
      // O nome do registro abre o bloco no celular e dispensa o rótulo.
      isValidElement<{ 'data-rotulo'?: string; className?: string }>(celula) &&
      colunas[indice] &&
      !celula.props.className?.split(' ').includes(t.principal)
        ? cloneElement(celula, { 'data-rotulo': colunas[indice] })
        : celula,
    ),
  )
}

type CartaoTabelaProps = {
  colunas: string[]
  /** As linhas da página atual. */
  linhas: ReactNode[]
  topo: Ref<HTMLElement>
  className?: string
  larguraMinima?: number
  /** Outra página a caminho do backend: a atual fica, marcada como ocupada. */
  atualizando?: boolean
  /** O que aparece embaixo do cabeçalho no lugar das linhas (vazio, carregando, erro). */
  aviso?: ReactNode
}

/** A tabela na moldura; quem pagina (no front ou no backend) passa só a página atual. */
function CartaoTabela({
  colunas,
  linhas,
  topo,
  className,
  larguraMinima = 640,
  atualizando = false,
  aviso,
}: CartaoTabelaProps) {
  return (
    <Moldura ref={topo} className={className} aria-busy={atualizando}>
      <TabelaPadrao larguraMinima={larguraMinima}>
        <thead>
          <tr>
            {colunas.map((coluna) => (
              // A coluna sem título é a das ações: o cabeçalho fica parado junto com ela.
              <th key={coluna} scope="col" className={coluna === '' ? t.acoes : undefined}>
                {coluna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{linhas.map((linha) => comRotulos(linha, colunas))}</tbody>
      </TabelaPadrao>
      {aviso}
    </Moldura>
  )
}

/** Tabela paginada no front, com 10 linhas por página. */
export function Tabela({
  colunas,
  vazio,
  linhas,
  rotuloPaginacao = 'Páginas da tabela',
  reiniciarCom,
  className,
  larguraMinima,
}: TabelaProps) {
  const { paginacao, topo } = usePaginacao<ReactNode, HTMLElement>(linhas, { reiniciarCom })
  return (
    <>
      <CartaoTabela
        colunas={colunas}
        linhas={paginacao.itensDaPagina}
        topo={topo}
        className={className}
        larguraMinima={larguraMinima}
        aviso={linhas.length === 0 && <Estado tipo="vazio">{vazio}</Estado>}
      />
      <Paginacao paginacao={paginacao} rotulo={rotuloPaginacao} />
    </>
  )
}

/** O que a TabelaDoBackend usa do que o useListaPaginada devolve. */
export type ListaDoBackend<T> = Pick<
  ReturnType<typeof useListaPaginada<PaginaDoBackend<T>>>,
  'paginacao' | 'topo' | 'carregando' | 'atualizando' | 'erro' | 'recarregar'
>

type TabelaDoBackendProps<T> = {
  colunas: string[]
  vazio: string
  lista: ListaDoBackend<T>
  /** A linha (<tr>) de cada item da página. */
  linha: (item: T) => ReactNode
  rotuloPaginacao: string
  /** Texto enquanto a primeira página não chega. */
  carregandoTexto: string
  className?: string
  /** Largura (px) abaixo da qual a tabela rola; aumente quando há muitas colunas. */
  larguraMinima?: number
}

/**
 * A mesma tabela, com a página que o backend devolve: "Carregando" só na
 * primeira vez, a página anterior na tela enquanto a próxima chega e o erro
 * com o Tentar novamente.
 */
export function TabelaDoBackend<T>({
  colunas,
  vazio,
  lista,
  linha,
  rotuloPaginacao,
  carregandoTexto,
  className,
  larguraMinima,
}: TabelaDoBackendProps<T>) {
  const { paginacao, topo, carregando, atualizando, erro, recarregar } = lista
  const itens = !erro && paginacao ? paginacao.itensDaPagina : []

  let aviso: ReactNode = null
  if (carregando) {
    aviso = <Estado tipo="carregando">{carregandoTexto}</Estado>
  } else if (erro) {
    aviso = (
      <Estado tipo="erro" onTentarDeNovo={recarregar}>
        {erro}
      </Estado>
    )
  } else if (itens.length === 0) {
    aviso = <Estado tipo="vazio">{vazio}</Estado>
  }

  return (
    <>
      <CartaoTabela
        colunas={colunas}
        linhas={itens.map(linha)}
        topo={topo}
        className={className}
        larguraMinima={larguraMinima}
        atualizando={atualizando}
        aviso={aviso}
      />
      {paginacao && !erro && <Paginacao paginacao={paginacao} rotulo={rotuloPaginacao} carregando={atualizando} />}
    </>
  )
}

type AcoesLinhaProps = {
  /** Nome do registro, para o rótulo acessível do menu "⋯". */
  nome: string
  onVer: () => void
  onEditar: () => void
  onExcluir: () => void
  /** Outras ações raras do registro (ex.: encerrar o período), no "⋯" antes do Excluir. */
  maisAcoes?: ItemMenu[]
}

/**
 * Ações da linha de uma tabela do painel: Ver e Editar à vista; as raras e o
 * Excluir no "⋯", para o excluir não ficar a um clique distraído do Editar.
 */
export function AcoesLinha({ nome, onVer, onEditar, onExcluir, maisAcoes = [] }: AcoesLinhaProps) {
  return (
    <span className={styles.acoesLinha}>
      <Button size="sm" icon="eye" onClick={onVer}>
        Ver
      </Button>
      <Button size="sm" icon="edit" onClick={onEditar}>
        Editar
      </Button>
      <MenuBotao
        somenteIcone
        icon="more"
        size="sm"
        itens={[
          ...maisAcoes,
          {
            id: 'excluir',
            rotulo: 'Excluir',
            descricao: 'Apaga o cadastro; pede confirmação antes',
            icone: 'trash',
            perigo: true,
            onSelecionar: onExcluir,
          },
        ]}
      >
        {`Mais ações para ${nome}`}
      </MenuBotao>
    </span>
  )
}
