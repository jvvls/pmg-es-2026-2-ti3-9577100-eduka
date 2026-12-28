import type { ReactNode } from 'react'
import { Estado } from '../../../../components/ui/Estado/Estado'
import styles from './EstadoTurmas.module.css'

/** Carregando, erro ou "sem turmas" enquanto não há turma/disciplina para escolher. */
export function EstadoTurmas({
  carregando,
  erro,
  onTentarDeNovo,
  children = 'Assim que a secretaria alocar você em uma turma, você pode cadastrar avaliações e lançar notas.',
}: {
  carregando: boolean
  erro: string | null
  onTentarDeNovo: () => void
  /** O que muda na tela quando a primeira turma chegar. */
  children?: ReactNode
}) {
  if (carregando) {
    return (
      <Estado tipo="carregando" className={styles.estado}>
        Carregando suas turmas…
      </Estado>
    )
  }
  if (erro) {
    return (
      <Estado tipo="erro" className={styles.estado} onTentarDeNovo={onTentarDeNovo}>
        {erro}
      </Estado>
    )
  }
  return (
    <Estado tipo="vazio" className={styles.estado} titulo="Você ainda não tem turmas.">
      {children}
    </Estado>
  )
}
