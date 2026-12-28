import type { ReactNode } from 'react'
import { Estado } from '../../ui/Estado/Estado'
import styles from './SecaoTurmas.module.css'

export type ItemSecaoTurmas = {
  chave: string | number
  /** Um TurmaComDisciplinas. */
  conteudo: ReactNode
}

type SecaoTurmasProps = {
  /** Título da seção e nome acessível da região (ex.: "Minhas turmas"). */
  titulo: string
  /** Linha abaixo do título, só com turmas carregadas. */
  resumo?: ReactNode
  itens: ItemSecaoTurmas[]
  carregando?: boolean
  erro?: string | null
  onTentarNovamente?: () => void
  textoCarregando: string
  /** Texto quando não há turmas. */
  vazio: ReactNode
}

/** Todas as turmas de uma pessoa, uma embaixo da outra (Meus dados do aluno e Meu perfil do professor). */
export function SecaoTurmas({
  titulo,
  resumo,
  itens,
  carregando = false,
  erro = null,
  onTentarNovamente,
  textoCarregando,
  vazio,
}: SecaoTurmasProps) {
  const pronto = !carregando && !erro
  return (
    <section aria-label={titulo}>
      <header className={styles.topo}>
        <h3 className={styles.titulo}>{titulo}</h3>
        {pronto && itens.length > 0 && resumo && <p className={styles.resumo}>{resumo}</p>}
      </header>

      {carregando && (
        <Estado tipo="carregando" className={styles.estado}>
          {textoCarregando}
        </Estado>
      )}
      {!carregando && erro && (
        <Estado tipo="erro" className={styles.estado} onTentarDeNovo={onTentarNovamente}>
          {erro}
        </Estado>
      )}
      {pronto && itens.length === 0 && (
        <Estado tipo="vazio" className={styles.estado}>
          {vazio}
        </Estado>
      )}

      {pronto && itens.length > 0 && (
        <ul className={styles.turmas} aria-label="Turmas">
          {itens.map((item) => (
            <li key={item.chave}>{item.conteudo}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

export type DisciplinaDaTurma = {
  id: number
  nome: string
  codigo: string | null
  /** Ao lado do nome (ex.: professor e carga horária). */
  detalhe: ReactNode
  /** Atalhos da disciplina (ex.: Avaliações e Chamada do professor). */
  acoes?: ReactNode
}

type TurmaComDisciplinasProps = {
  nome: string
  codigo: string | null
  /** Situação no canto (ex.: Badge "Ativa"). */
  situacao: ReactNode
  /** Dados da turma em uma linha (curso, período, turno...). */
  etiquetas: string[]
  /** Resumo acima das disciplinas (ex.: "7 disciplinas · 760 h no total"). */
  resumo: string
  disciplinas: DisciplinaDaTurma[]
  semDisciplinas: string
}

/** Uma turma com a grade de disciplinas, para os itens da SecaoTurmas. */
export function TurmaComDisciplinas({
  nome,
  codigo,
  situacao,
  etiquetas,
  resumo,
  disciplinas,
  semDisciplinas,
}: TurmaComDisciplinasProps) {
  return (
    <article className={styles.turma} aria-label={`Turma ${nome}`}>
      <header className={styles.turmaTopo}>
        <h4 className={styles.turmaNome}>
          {nome}
          {codigo && <span className={styles.codigo}> · {codigo}</span>}
        </h4>
        {situacao}
      </header>

      <ul className={styles.etiquetas} aria-label={`Dados da turma ${nome}`}>
        {etiquetas.map((etiqueta) => (
          <li key={etiqueta}>{etiqueta}</li>
        ))}
      </ul>

      {disciplinas.length === 0 ? (
        <p className={styles.resumo}>{semDisciplinas}</p>
      ) : (
        <>
          <p className={styles.resumo}>{resumo}</p>
          <ul className={styles.disciplinas} aria-label={`Disciplinas de ${nome}`}>
            {disciplinas.map((d) => (
              <li key={d.id}>
                <span className={styles.disciplinaNome}>
                  {d.nome}
                  {d.codigo && <span className={styles.codigo}> · {d.codigo}</span>}
                </span>
                <span className={styles.detalhe}>{d.detalhe}</span>
                {d.acoes && <div className={styles.acoes}>{d.acoes}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  )
}
