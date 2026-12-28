import { useNavigate } from 'react-router'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { Moldura, Tabela } from '../../../../components/ui/Tabela/Tabela'
import t from '../../../../components/ui/Tabela/Tabela.module.css'
import { Icon } from '../../../../components/ui/Icon/Icon'
import { Atalhos, EstadoDashboard, Medidor, Painel, PainelVazio } from '../../../../components/layout/Dashboard/Dashboard'
import { StatCard, StatCards } from '../../../../components/ui/StatCard/StatCard'
import { useCarregamento } from '../../../../hooks/useCarregamento'
import { paths, type EstadoAbrirCadastro } from '../../../../routes/paths'
import { obterDashboardSecretaria } from '../../../../services/dashboard/dashboardService'
import { ROTULOS_TURNO } from '../../../../types/academico/alocacao'
import type { DashboardSecretaria, OcupacaoTurma } from '../../../../types/dashboard/dashboard'
import { ROTULOS_STATUS_MATRICULA, type StatusMatricula } from '../../../../types/academico/matricula'
import { plural } from '../../../../utils/formatters'
import { PedidosCorrecao } from '../../components/alunos/PedidosCorrecao/PedidosCorrecao'
import { SecretariaLayout } from '../../layouts/SecretariaLayout'
import styles from './Inicio.module.css'

/** Ordem das linhas na situação das matrículas. */
const SITUACOES: StatusMatricula[] = ['ATIVA', 'CONCLUIDA', 'TRANCADA', 'CANCELADA']

type Curso = {
  nome: string
  turmas: OcupacaoTurma[]
  alunos: number
  vagas: number
}

/** Turmas agrupadas por curso, na ordem em que os cursos aparecem; dentro do curso, pelo nome da turma. */
function agruparPorCurso(turmas: OcupacaoTurma[]): Curso[] {
  const porCurso = new Map<string, Curso>()
  for (const turma of turmas) {
    const curso = porCurso.get(turma.cursoNome) ?? { nome: turma.cursoNome, turmas: [], alunos: 0, vagas: 0 }
    curso.turmas.push(turma)
    curso.alunos += turma.matriculasAtivas
    curso.vagas += turma.vagas
    porCurso.set(turma.cursoNome, curso)
  }
  const cursos = [...porCurso.values()]
  for (const curso of cursos) {
    curso.turmas.sort((a, b) => a.turmaNome.localeCompare(b.turmaNome, 'pt-BR', { numeric: true }))
  }
  return cursos
}

/**
 * Início da SECRETARIA (IU14): o que pede ação primeiro (pendências e pedidos de
 * correção), os números de matrícula e a ocupação de cada turma, por curso.
 */
export function Inicio() {
  const { dados, carregando, erro, recarregar } = useCarregamento<DashboardSecretaria | null>(
    obterDashboardSecretaria,
    null,
    'Não foi possível encontrar os dados da escola.',
  )

  const navigate = useNavigate()

  // Os pedidos de correção e os atalhos não dependem do resumo: uma falha nele não os esconde.
  return (
    <SecretariaLayout titulo="Início" subtitulo="O que precisa de você hoje, as matrículas e as vagas nas turmas.">
      <EstadoDashboard carregando={carregando} erro={erro} onTentarDeNovo={recarregar} />
      {dados && <Numeros dados={dados} />}

      <Atalhos
        titulo="Atalhos do dia"
        itens={[
          {
            rotulo: 'Cadastrar aluno',
            icon: 'plus',
            onClick: () =>
              navigate(paths.secretaria.alunos, { state: { abrirCadastro: true } satisfies EstadoAbrirCadastro }),
          },
          { rotulo: 'Matricular aluno', icon: 'check', onClick: () => navigate(paths.secretaria.matriculas) },
          {
            rotulo: 'Criar turma',
            icon: 'book',
            onClick: () => navigate(`${paths.secretaria.academico}?aba=turmas`),
          },
          { rotulo: 'Alocar professores', icon: 'graduationCap', onClick: () => navigate(paths.secretaria.alocacoes) },
        ]}
      />

      <PedidosCorrecao onVerAlunos={() => navigate(paths.secretaria.alunos)} />

      {dados && (
        <>
          <OcupacaoDasTurmas turmas={dados.turmas} />
          <SituacaoDasMatriculas porSituacao={dados.matriculasPorSituacao} />
        </>
      )}
    </SecretariaLayout>
  )
}

/** Pendências e os três números do topo. */
function Numeros({ dados }: { dados: DashboardSecretaria }) {
  const { matriculasPorSituacao, vagas, turmas } = dados
  const ativas = matriculasPorSituacao.ATIVA ?? 0
  const ocupacao = vagas.ofertadas > 0 ? Math.round((vagas.ocupadas / vagas.ofertadas) * 100) : 0

  return (
    <>
      <Pendencias dados={dados} />

      <StatCards rotulo="Resumo de matrículas">
        <StatCard
          label="Alunos matriculados"
          value={ativas}
          descricao={
            turmas.length === 0
              ? 'Nenhuma turma ativa'
              : `Em ${turmas.length} ${plural(turmas.length, 'turma ativa', 'turmas ativas')}`
          }
        />
        <StatCard
          label="Vagas ocupadas"
          value={`${ocupacao}%`}
          descricao={
            vagas.ofertadas === 0
              ? 'Nenhuma vaga aberta'
              : `${vagas.ocupadas} de ${vagas.ofertadas} · ${vagas.livres} ${plural(vagas.livres, 'livre', 'livres')}`
          }
        />
        <StatCard label="Novas matrículas" value={dados.matriculasUltimos30Dias} descricao="Nos últimos 30 dias" />
      </StatCards>
    </>
  )
}

/** Faixa do que pede ação; some quando está tudo em dia. */
function Pendencias({ dados }: { dados: DashboardSecretaria }) {
  const navigate = useNavigate()
  const semTurma = dados.alunosSemTurma
  const lotadas = dados.vagas.turmasLotadas
  if (semTurma === 0 && lotadas === 0) return null

  return (
    <section className={styles.pendencias} aria-label="Para resolver">
      <h2 className={styles.pendenciasTitulo}>
        <Icon name="alert" size={16} />
        Para resolver
      </h2>
      <ul className={styles.pendenciasLista}>
        {semTurma > 0 && (
          <li className={styles.pendencia}>
            <span>
              <strong>{semTurma}</strong> {plural(semTurma, 'aluno cadastrado está', 'alunos cadastrados estão')} sem
              turma
            </span>
            <Button size="sm" icon="arrowRight" onClick={() => navigate(paths.secretaria.matriculas)}>
              Matricular
            </Button>
          </li>
        )}
        {lotadas > 0 && (
          <li className={styles.pendencia}>
            <span>
              <strong>{lotadas}</strong> {plural(lotadas, 'turma está lotada', 'turmas estão lotadas')}
            </span>
            <Button
              size="sm"
              icon="arrowRight"
              onClick={() => navigate(`${paths.secretaria.academico}?aba=turmas`)}
            >
              Ver turmas
            </Button>
          </li>
        )}
      </ul>
    </section>
  )
}

function OcupacaoDasTurmas({ turmas }: { turmas: OcupacaoTurma[] }) {
  const cursos = agruparPorCurso(turmas)
  const periodos = [...new Set(turmas.map((t) => t.periodoLetivoNome))]
  return (
    <Painel
      titulo="Ocupação das turmas"
      descricao={periodos.length === 1 ? `Turmas ativas de ${periodos[0]}, por curso.` : 'Turmas ativas, por curso.'}
    >
      {cursos.length === 0 ? (
        <PainelVazio>Nenhuma turma ativa no momento.</PainelVazio>
      ) : (
        <div className={styles.cursos}>
          {cursos.map((curso) => (
            <section key={curso.nome} className={styles.curso} aria-label={curso.nome}>
              <header className={styles.cursoTopo}>
                <h3 className={styles.cursoNome}>{curso.nome}</h3>
                <span className={styles.cursoResumo}>
                  {curso.alunos} {plural(curso.alunos, 'aluno', 'alunos')} · {curso.turmas.length}{' '}
                  {plural(curso.turmas.length, 'turma', 'turmas')} · {Math.max(curso.vagas - curso.alunos, 0)}{' '}
                  {plural(curso.vagas - curso.alunos, 'vaga livre', 'vagas livres')}
                </span>
              </header>
              <Moldura>
                <Tabela legenda={`Turmas de ${curso.nome}`} larguraMinima={420} className={styles.ocupacao}>
                  <thead>
                    <tr>
                      <th scope="col">Turma</th>
                      <th scope="col">Turno</th>
                      <th scope="col" className={t.numero}>
                        Ocupação
                      </th>
                      <th scope="col">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curso.turmas.map((turma) => (
                      <LinhaTurma key={turma.turmaId} turma={turma} />
                    ))}
                  </tbody>
                </Tabela>
              </Moldura>
            </section>
          ))}
        </div>
      )}
    </Painel>
  )
}

function LinhaTurma({ turma }: { turma: OcupacaoTurma }) {
  const lotada = turma.matriculasAtivas >= turma.vagas
  return (
    <tr>
      <td className={t.principal}>{turma.turmaNome}</td>
      <td data-rotulo="Turno">{ROTULOS_TURNO[turma.turno]}</td>
      <td data-rotulo="Ocupação" className={t.numero}>
        <Medidor
          valor={turma.matriculasAtivas}
          maximo={turma.vagas}
          rotulo={`Ocupação da turma ${turma.turmaNome}`}
          alerta={lotada}
        />
      </td>
      <td data-rotulo="Situação">{lotada ? <Badge tone="danger">Lotada</Badge> : '—'}</td>
    </tr>
  )
}

/** Quantas matrículas há em cada situação, inclusive as zeradas. */
function SituacaoDasMatriculas({ porSituacao }: { porSituacao: Record<StatusMatricula, number> }) {
  const navigate = useNavigate()
  const total = SITUACOES.reduce((soma, s) => soma + (porSituacao[s] ?? 0), 0)

  return (
    <Painel
      titulo="Situação das matrículas"
      descricao={`${total} ${plural(total, 'matrícula', 'matrículas')} de todos os períodos.`}
      acao={
        <Button size="sm" icon="arrowRight" onClick={() => navigate(paths.secretaria.matriculas)}>
          Ver matrículas
        </Button>
      }
    >
      {total === 0 ? (
        <PainelVazio>Nenhuma matrícula registrada ainda.</PainelVazio>
      ) : (
        <Moldura>
          <Tabela legenda="Matrículas por situação" larguraMinima={320}>
            <thead>
              <tr>
                <th scope="col">Situação</th>
                <th scope="col" className={t.numero}>
                  Matrículas
                </th>
              </tr>
            </thead>
            <tbody>
              {SITUACOES.map((s) => (
                <tr key={s}>
                  <td className={t.principal}>{ROTULOS_STATUS_MATRICULA[s]}</td>
                  <td data-rotulo="Matrículas" className={t.numero}>
                    {porSituacao[s] ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </Moldura>
      )}
    </Painel>
  )
}
