import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Colunas, Painel } from '../../../../components/layout/Dashboard/Dashboard'
import { Button } from '../../../../components/ui/Button/Button'
import { Dados } from '../../../../components/ui/Dados/Dados'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { paths } from '../../../../routes/paths'
import { useModulos } from '../../../../services/acesso/modulosSessao'
import { buscarHistoricoFinanceiro } from '../../../../services/financeiro/pagamentoAlunoService'
import { buscarBoletim, listarMinhasAvaliacoes } from '../../../../services/portal/portalAlunoService'
import { podePagar, type CobrancaDoHistorico, type HistoricoFinanceiro } from '../../../../types/financeiro/pagamentoAluno'
import type { AvaliacaoDoAluno, BoletimTurma } from '../../../../types/portal/portalAluno'
import { formatarDiaMes, formatarPontos, hojeIso, plural } from '../../../../utils/formatters'
import { PERCENTUAL_APROVACAO } from '../../../professor/notas'
import { SecaoAvaliacoes } from '../../components/AgendaAvaliacoes/AgendaAvaliacoes'
import { ModalPagamento } from '../../components/ModalPagamento/ModalPagamento'
import { ProximaMensalidade } from '../../components/ProximaMensalidade/ProximaMensalidade'
import { aproveitamento, emRecuperacao, somarFrequencias } from '../../formatacao'
import { useDadosDoAluno } from '../../hooks/useDadosDoAluno'
import { AlunoLayout } from '../../layouts/AlunoLayout'
import styles from './Inicio.module.css'

const SEM_TURMAS: BoletimTurma[] = []
const NENHUMA: AvaliacaoDoAluno[] = []

/** Janela das próximas provas e tarefas (IU27). */
const DIAS_PROXIMAS = 15

/** "AAAA-MM-DD" mais `dias`, sem passar pelo fuso. */
function somarDias(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10)
}

/**
 * Início do ALUNO (IU27): a próxima mensalidade com o Pagar agora, as provas e
 * tarefas dos próximos 15 dias agrupadas por dia e, ao lado, a média, a
 * frequência e o aproveitamento de cada disciplina das turmas que ele cursa.
 * Cada bloco carrega sozinho: uma falha não esconde os outros.
 */
export function Inicio() {
  const comFinanceiro = useModulos()('GESTAO_FINANCEIRA')
  return (
    <AlunoLayout
      titulo="Início"
      subtitulo={
        comFinanceiro ? 'Sua mensalidade, suas notas e o que vem pela frente.' : 'Suas notas e o que vem pela frente.'
      }
    >
      {comFinanceiro && <Mensalidade />}
      <Colunas>
        <ProximasAvaliacoes />
        <Desempenho />
      </Colunas>
    </AlunoLayout>
  )
}

function Erro({ mensagem, onTentarDeNovo }: { mensagem: string; onTentarDeNovo: () => void }) {
  return (
    <Estado tipo="erro" className={styles.estado} onTentarDeNovo={onTentarDeNovo}>
      {mensagem}
    </Estado>
  )
}

/** Some quando não há cobrança em aberto. */
function Mensalidade() {
  const { dados, carregando, erro, recarregar } = useDadosDoAluno<HistoricoFinanceiro | null>(
    buscarHistoricoFinanceiro,
    null,
  )
  const [pagando, setPagando] = useState<CobrancaDoHistorico | null>(null)
  const [pagou, setPagou] = useState(false)

  // A que vence (ou venceu) primeiro, como no destaque de Pagamentos.
  const proxima = (dados?.cobrancas ?? [])
    .filter((c) => podePagar(c.status))
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento))[0]

  if (carregando) return null
  if (erro) return <Erro mensagem={`Não foi possível carregar sua mensalidade. ${erro}`} onTentarDeNovo={recarregar} />

  return (
    <>
      {proxima && <ProximaMensalidade cobranca={proxima} onPagar={setPagando} rotuloBotao="Pagar agora" />}
      {pagando && (
        <ModalPagamento
          cobranca={pagando}
          onPago={() => setPagou(true)}
          onFechar={() => {
            setPagando(null)
            if (pagou) {
              setPagou(false)
              recarregar()
            }
          }}
        />
      )}
    </>
  )
}

type MetricaProps = {
  valor: string
  sufixo?: string
  descricao: string
  alerta?: boolean
}

/** Uma métrica do painel: o número e uma linha de explicação. */
function Metrica({ valor, sufixo, descricao, alerta = false }: MetricaProps) {
  return (
    <>
      <span className={`${styles.metrica} ${alerta ? styles.alerta : ''}`}>
        <strong>{valor}</strong>
        {sufixo && <small> {sufixo}</small>}
      </span>
      <span className={styles.descricao}>{descricao}</span>
    </>
  )
}

/**
 * Painel "Seu desempenho": média geral (0 a 10) e frequência das turmas que o
 * aluno cursa agora, o bimestre em andamento e o aproveitamento de cada disciplina.
 */
function Desempenho() {
  const navigate = useNavigate()
  // Sem o controle de frequência contratado, a escola não registra chamada.
  const comFrequencia = useModulos()('CONTROLE_FREQUENCIA')
  const { dados: turmas, carregando, erro, recarregar } = useDadosDoAluno(buscarBoletim, SEM_TURMAS)

  if (carregando) {
    return (
      <Estado tipo="carregando" className={styles.estado}>
        Carregando suas notas…
      </Estado>
    )
  }
  if (erro) return <Erro mensagem={erro} onTentarDeNovo={recarregar} />

  const ativas = turmas.filter((t) => t.situacaoMatricula === 'ATIVA')
  const disciplinas = ativas.flatMap((t) => t.disciplinas)
  if (disciplinas.length === 0) {
    const trancada = turmas.find((t) => t.situacaoMatricula === 'TRANCADA')
    if (ativas.length === 0 && trancada) {
      return (
        <Estado
          tipo="vazio"
          className={styles.estado}
          titulo={`Sua matrícula na turma ${trancada.turmaNome} está trancada.`}
        >
          Suas notas anteriores continuam no Boletim. Para voltar a cursar, fale com a secretaria da escola.
        </Estado>
      )
    }
    return (
      <Estado tipo="vazio" className={styles.estado} titulo="Você ainda não está cursando nenhuma turma.">
        Assim que a secretaria fizer sua matrícula, suas notas aparecem aqui.
      </Estado>
    )
  }

  const avaliados = disciplinas.reduce((soma, d) => soma + d.pontosAvaliados, 0)
  const obtidos = disciplinas.reduce((soma, d) => soma + d.pontosObtidos, 0)
  // As avaliações valem pontos: a média é a proporção do que já foi avaliado, numa escala de 0 a 10.
  const media = avaliados > 0 ? Math.round((obtidos / avaliados) * 100) / 10 : null
  const abaixo = disciplinas.filter(emRecuperacao)

  const frequencia = somarFrequencias(
    ativas.map((t) => t.frequencia),
    ativas[0]?.limiteFaltasPercentual ?? 0,
  )
  const maisFaltas = disciplinas
    .filter((d) => (d.frequencia?.faltas ?? 0) > 0)
    .sort((a, b) => (b.frequencia?.faltas ?? 0) - (a.frequencia?.faltas ?? 0))[0]
  const faltasDela = maisFaltas?.frequencia?.faltas ?? 0

  const hoje = hojeIso()
  const bimestreAtual = ativas.flatMap((t) => t.bimestres).find((b) => b.inicio <= hoje && hoje <= b.fim)

  // Pior aproveitamento primeiro: o que pede atenção fica em cima; sem nota, no fim.
  const porDisciplina = disciplinas
    .map((d) => ({
      id: d.disciplinaId,
      nome: d.disciplinaNome,
      percentual: aproveitamento(d.pontosObtidos, d.pontosAvaliados),
    }))
    .sort((a, b) => (a.percentual ?? 101) - (b.percentual ?? 101) || a.nome.localeCompare(b.nome, 'pt-BR'))

  return (
    <Painel
      titulo="Seu desempenho"
      descricao={bimestreAtual && `${bimestreAtual.numero}º bimestre · até ${formatarDiaMes(bimestreAtual.fim)}`}
      acao={
        <Button size="sm" onClick={() => navigate(paths.aluno.boletim)}>
          Ver boletim
        </Button>
      }
    >
      <Dados
        itens={[
          {
            rotulo: 'Média geral',
            valor: (
              <Metrica
                valor={media === null ? '—' : formatarPontos(media)}
                sufixo="de 10"
                descricao={
                  media === null
                    ? 'Sem notas lançadas ainda'
                    : abaixo.length === 0
                      ? 'Todas as disciplinas na média'
                      : `Abaixo da média: ${abaixo.map((d) => d.disciplinaNome).join(', ')}`
                }
                alerta={media !== null && media < PERCENTUAL_APROVACAO * 10}
              />
            ),
          },
          ...(comFrequencia
            ? [
                {
                  rotulo: 'Frequência',
                  valor: (
                    <Metrica
                      valor={frequencia === null ? '—' : `${formatarPontos(frequencia.percentualFrequencia)}%`}
                      descricao={
                        frequencia === null
                          ? 'Sem aulas registradas ainda'
                          : maisFaltas
                            ? `Mais faltas em ${maisFaltas.disciplinaNome}: ${faltasDela} ${plural(faltasDela, 'falta', 'faltas')}`
                            : 'Nenhuma falta até agora'
                      }
                      alerta={frequencia?.alertaFaltas}
                    />
                  ),
                },
              ]
            : []),
        ]}
      />

      <h3 className={styles.subtitulo}>Por disciplina</h3>
      <ul className={styles.disciplinas}>
        {porDisciplina.map((d) => {
          const abaixoDaMedia = d.percentual !== null && d.percentual < PERCENTUAL_APROVACAO * 100
          return (
            <li key={d.id}>
              <span>{d.nome}</span>
              <span className={`${styles.percentual} ${abaixoDaMedia ? styles.alerta : ''}`}>
                {d.percentual === null ? '—' : `${d.percentual}%`}
              </span>
            </li>
          )
        })}
      </ul>
    </Painel>
  )
}

function ProximasAvaliacoes() {
  const navigate = useNavigate()
  const { dados: avaliacoes, carregando, erro, recarregar } = useDadosDoAluno(listarMinhasAvaliacoes, NENHUMA)

  if (carregando) {
    return (
      <Estado tipo="carregando" className={styles.estado}>
        Carregando suas provas e tarefas…
      </Estado>
    )
  }
  if (erro) return <Erro mensagem={erro} onTentarDeNovo={recarregar} />

  const hoje = hojeIso()
  const limite = somarDias(hoje, DIAS_PROXIMAS)
  // O backend já manda por data.
  const proximas = avaliacoes.filter((a) => a.data >= hoje && a.data <= limite)

  return (
    <SecaoAvaliacoes
      titulo="Próximas provas e tarefas"
      vazio={`Nada marcado para os próximos ${DIAS_PROXIMAS} dias.`}
      avaliacoes={proximas}
      resumo
      acao={
        <Button size="sm" onClick={() => navigate(`${paths.aluno.boletim}?aba=provas`)}>
          Ver todas as provas e tarefas
        </Button>
      }
    />
  )
}
