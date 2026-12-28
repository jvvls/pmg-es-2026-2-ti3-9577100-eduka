import { useNavigate, useSearchParams } from 'react-router'
import { Abas } from '../../../../../components/ui/Abas/Abas'
import { Button } from '../../../../../components/ui/Button/Button'
import { Estado } from '../../../../../components/ui/Estado/Estado'
import { useRotasAcademicas } from '../../../../../routes/areas'
import { useEstruturaAcademica } from '../../../hooks/useEstruturaAcademica'
import { SecretariaLayout } from '../../../layouts/SecretariaLayout'
import { Cursos } from './Cursos'
import { Disciplinas } from './Disciplinas'
import { PeriodosLetivos } from './PeriodosLetivos'
import styles from './PainelSecretaria.module.css'
import { Turmas } from './Turmas'

// Na ordem em que a estrutura é montada: o período e o curso vêm antes da
// disciplina, e a turma usa os três.
const ABAS = [
  { id: 'periodos', rotulo: 'Períodos letivos' },
  { id: 'cursos', rotulo: 'Cursos' },
  { id: 'disciplinas', rotulo: 'Disciplinas' },
  { id: 'turmas', rotulo: 'Turmas' },
] as const

type Aba = (typeof ABAS)[number]['id']

function abaValida(valor: string | null): Aba {
  return ABAS.some((a) => a.id === valor) ? (valor as Aba) : 'periodos'
}

/**
 * Painel acadêmico da secretaria (rota paths.secretaria.academico, ou paths.master.academico na gestão). A aba
 * fica na URL (?aba=cursos), para o recarregar e o voltar do navegador
 * manterem a tela.
 */
export function SecretariaDashboard() {
  const navigate = useNavigate()
  const rotas = useRotasAcademicas()
  const [params, setParams] = useSearchParams()
  const aba = abaValida(params.get('aba'))
  const estrutura = useEstruturaAcademica()

  function trocarAba(nova: Aba) {
    setParams(nova === 'periodos' ? {} : { aba: nova }, { replace: true })
  }

  return (
    <SecretariaLayout
      titulo="Acadêmico"
      subtitulo="Monte a estrutura da escola: períodos, cursos, disciplinas e turmas."
    >
      <Abas<Aba>
        rotulo="Estrutura acadêmica"
        itens={ABAS}
        ativa={aba}
        onTrocar={trocarAba}
        painelId="painel-academico"
        acao={
          <Button icon="graduationCap" onClick={() => navigate(rotas.alocacoes)}>
            Alocação de professores
          </Button>
        }
      />

      <section id="painel-academico" role="tabpanel" aria-labelledby={`aba-${aba}`} className={styles.painel}>
        {estrutura.carregando && <Estado tipo="carregando">Carregando a estrutura acadêmica…</Estado>}

        {!estrutura.carregando && estrutura.erro && (
          <Estado tipo="erro" onTentarDeNovo={estrutura.recarregar}>
            {estrutura.erro}
          </Estado>
        )}

        {!estrutura.carregando && !estrutura.erro && (
          <>
            {aba === 'periodos' && (
              <PeriodosLetivos
                periodos={estrutura.periodos}
                onCadastrar={estrutura.cadastrarPeriodo}
                onAtualizar={estrutura.editarPeriodo}
                onEncerrar={estrutura.encerrarPeriodo}
                onAbrirMatriculas={estrutura.abrirMatriculas}
                onExcluir={estrutura.removerPeriodo}
              />
            )}
            {aba === 'cursos' && (
              <Cursos
                cursos={estrutura.cursos}
                onCadastrar={estrutura.cadastrarCurso}
                onAtualizar={estrutura.editarCurso}
                onExcluir={estrutura.removerCurso}
              />
            )}
            {aba === 'disciplinas' && (
              <Disciplinas
                disciplinas={estrutura.disciplinas}
                cursos={estrutura.cursos}
                onCadastrar={estrutura.cadastrarDisciplina}
                onAtualizar={estrutura.editarDisciplina}
                onExcluir={estrutura.removerDisciplina}
              />
            )}
            {aba === 'turmas' && (
              <Turmas
                periodos={estrutura.periodos}
                cursos={estrutura.cursos}
                disciplinas={estrutura.disciplinas}
                onCadastrar={estrutura.cadastrarTurma}
                onAtualizar={estrutura.editarTurma}
                onExcluir={estrutura.removerTurma}
              />
            )}
          </>
        )}
      </section>
    </SecretariaLayout>
  )
}
