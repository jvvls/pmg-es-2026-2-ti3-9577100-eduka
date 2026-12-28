import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { Painel, PainelVazio } from '../../../../components/layout/Dashboard/Dashboard'
import { Moldura, Tabela } from '../../../../components/ui/Tabela/Tabela'
import { DIAS_SEMANA,formatarHora, horaCurta } from '../../../../types/academico/horario'
import type { TurmaDoProfessor } from '../../../../types/academico/turmaProfessor'
import styles from './GradeSemanal.module.css'

/** Âncora da grade em Minhas turmas (o "Meu horário" do Início leva até ela). */
export const ANCORA_HORARIO = '#meu-horario'

type Aula = { turma: string; disciplina: string }

/** Aulas do professor por hora (linha) e dia (coluna), com as turmas ativas dele. */
function montarGrade(turmas: TurmaDoProfessor[]) {
  const aulas = new Map<string, Aula[]>()
  const horas = new Set<string>()
  let temSabado = false
  for (const turma of turmas.filter((t) => t.ativa)) {
    for (const disciplina of turma.disciplinas) {
      for (const horario of disciplina.horarios) {
        const hora = horaCurta(horario.horaInicio)
        horas.add(hora)
        if (horario.diaSemana === 'SABADO') temSabado = true
        const chave = `${hora}|${horario.diaSemana}`
        aulas.set(chave, [...(aulas.get(chave) ?? []), { turma: turma.nome, disciplina: disciplina.nome }])
      }
    }
  }
  const dias = DIAS_SEMANA.filter((d) => d.dia !== 'SABADO' || temSabado)
  return { horas: [...horas].sort(), dias, aulas }
}

/** Meu horário da semana (IU13): a grade com as aulas do professor por dia e horário. */
export function GradeSemanal({ turmas }: { turmas: TurmaDoProfessor[] }) {
  const { horas, dias, aulas } = montarGrade(turmas)
  const { hash } = useLocation()

  // A grade só existe depois de as turmas carregarem: a âncora do navegador não a acharia.
  useEffect(() => {
    if (hash !== ANCORA_HORARIO) return
    const grade = document.getElementById(ANCORA_HORARIO.slice(1))
    grade?.scrollIntoView({ block: 'start' })
    grade?.focus({ preventScroll: true })
  }, [hash])

  return (
    <Painel id={ANCORA_HORARIO.slice(1)} titulo="Meu horário da semana">
      {horas.length === 0 ? (
        <PainelVazio>
          A secretaria ainda não definiu o horário das suas aulas. Quando definir, ele aparece aqui.
        </PainelVazio>
      ) : (
        <Moldura>
          <Tabela larguraMinima={720} className={styles.grade}>
            <thead>
              <tr>
                <th scope="col" className={styles.hora}>
                  Horário
                </th>
                {dias.map((d) => (
                  <th key={d.dia} scope="col">
                    {d.longo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {horas.map((hora) => (
                <tr key={hora}>
                  <th scope="row" className={styles.hora}>
                    {formatarHora(hora)}
                  </th>
                  {dias.map((d) => (
                    <td key={d.dia} data-rotulo={d.longo}>
                      {(aulas.get(`${hora}|${d.dia}`) ?? []).map((aula) => (
                        <span key={`${aula.turma}|${aula.disciplina}`} className={styles.aula}>
                          <strong>{aula.turma}</strong>
                          <small>{aula.disciplina}</small>
                        </span>
                      ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Tabela>
        </Moldura>
      )}
    </Painel>
  )
}
