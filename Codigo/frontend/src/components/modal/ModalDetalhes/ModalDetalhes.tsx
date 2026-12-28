import { useId, useState, type ReactNode } from 'react'
import { Abas } from '../../ui/Abas/Abas'
import { Button } from '../../ui/Button/Button'
import { Dados, type Dado } from '../../ui/Dados/Dados'
import { Modal, ModalAlerta, ModalAviso } from '../Modal/Modal'
import styles from './ModalDetalhes.module.css'

export type ItemDetalhe = Dado

export type SecaoDetalhe = {
  titulo?: string
  itens: ItemDetalhe[]
}

/** Aba além da de dados. O conteúdo só é montado enquanto a aba está aberta. */
export type AbaDetalhe = {
  id: string
  rotulo: string
  conteudo: ReactNode
}

type ModalDetalhesProps = {
  titulo: string
  /** Linha abaixo do título (ex.: código, situação). */
  subtitulo?: ReactNode
  secoes: SecaoDetalhe[]
  /** Enquanto busca o detalhe no backend. */
  carregando?: boolean
  erro?: string | null
  /** Conteúdo extra depois das seções (ex.: uma lista). */
  children?: ReactNode
  /**
   * Abas além da de dados (ex.: "Financeiro"). Sem abas extras, o diálogo
   * mostra só as seções, sem barra de abas.
   */
  abas?: AbaDetalhe[]
  /** Rótulo da aba das seções, quando há abas extras. */
  rotuloDados?: string
  /** Botões de ação no rodapé, antes do "Fechar". */
  acoes?: ReactNode
  onFechar: () => void
}

const ABA_DADOS = 'dados'

/**
 * Diálogo só de leitura com os dados de uma entidade cadastrada, em seções de
 * rótulo/valor. Montado só enquanto está aberto.
 */
export function ModalDetalhes({
  titulo,
  subtitulo,
  secoes,
  carregando = false,
  erro = null,
  children,
  abas = [],
  rotuloDados = 'Dados',
  acoes,
  onFechar,
}: ModalDetalhesProps) {
  const [abaAtiva, setAbaAtiva] = useState(ABA_DADOS)
  const prefixo = useId()
  const extra = abas.find((a) => a.id === abaAtiva)
  const todas = [{ id: ABA_DADOS, rotulo: rotuloDados }, ...abas]

  return (
    <Modal
      titulo={titulo}
      subtitulo={subtitulo}
      tamanho="grande"
      onFechar={onFechar}
      rodape={
        <>
          {acoes}
          <Button onClick={onFechar}>Fechar</Button>
        </>
      }
    >
      {abas.length > 0 && (
        <Abas
          rotulo="Seções do cadastro"
          itens={todas}
          ativa={abaAtiva}
          onTrocar={setAbaAtiva}
          prefixoId={`${prefixo}-aba-`}
          painelId={`${prefixo}-painel`}
        />
      )}

      {extra ? (
        <div id={`${prefixo}-painel`} role="tabpanel" aria-labelledby={`${prefixo}-aba-${extra.id}`} className={styles.painel}>
          {extra.conteudo}
        </div>
      ) : (
        <PainelDados
          id={abas.length > 0 ? `${prefixo}-painel` : undefined}
          rotuladoPor={abas.length > 0 ? `${prefixo}-aba-${ABA_DADOS}` : undefined}
          secoes={secoes}
          carregando={carregando}
          erro={erro}
        >
          {children}
        </PainelDados>
      )}
    </Modal>
  )
}

type PainelDadosProps = {
  id?: string
  rotuladoPor?: string
  secoes: SecaoDetalhe[]
  carregando: boolean
  erro: string | null
  children?: ReactNode
}

/** As seções de rótulo/valor (a aba "Dados", quando há abas). */
function PainelDados({ id, rotuladoPor, secoes, carregando, erro, children }: PainelDadosProps) {
  return (
    <div id={id} role={id ? 'tabpanel' : undefined} aria-labelledby={rotuladoPor} className={styles.painel}>
      {carregando && <ModalAviso>Carregando…</ModalAviso>}
      {erro && <ModalAlerta>{erro}</ModalAlerta>}

      {!carregando &&
        !erro &&
        secoes.map((secao, indice) => (
          <section key={secao.titulo ?? indice} className={styles.secao}>
            {secao.titulo && <h3 className={styles.secaoTitulo}>{secao.titulo}</h3>}
            <Dados itens={secao.itens} />
          </section>
        ))}

      {!carregando && !erro && children}
    </div>
  )
}
