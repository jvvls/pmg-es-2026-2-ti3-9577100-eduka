import { Fragment, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Campo } from '../../../../components/formulario/Campo/Campo'
import { Select } from '../../../../components/formulario/Select/Select'
import { PainelVazio } from '../../../../components/layout/Dashboard/Dashboard'
import { Abas } from '../../../../components/ui/Abas/Abas'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { Opcoes } from '../../../../components/ui/Filtros/Filtros'
import { Icon } from '../../../../components/ui/Icon/Icon'
import { ItemLista, Lista } from '../../../../components/ui/Lista/Lista'
import { StatCard, StatCards } from '../../../../components/ui/StatCard/StatCard'
import { Moldura, Tabela } from '../../../../components/ui/Tabela/Tabela'
import t from '../../../../components/ui/Tabela/Tabela.module.css'
import { temModulo } from '../../../../services/acesso/modulosSessao'
import { buscarBoletim } from '../../../../services/portal/portalAlunoService'
import { ROTULOS_STATUS_MATRICULA } from '../../../../types/academico/matricula'
import {
  ROTULOS_TIPO_AVALIACAO,
  type AvaliacaoDoAluno,
  type BoletimTurma,
  type FrequenciaBoletim,
} from '../../../../types/portal/portalAluno'
import { formatarDiaMes, formatarPercentual, formatarPontos, hojeIso, plural } from '../../../../utils/formatters'
import { atingiuMedia, PERCENTUAL_APROVACAO } from '../../../professor/notas'
import { AgendaAvaliacoes } from '../../components/AgendaAvaliacoes/AgendaAvaliacoes'
import { aproveitamento } from '../../formatacao'
import { useDadosDoAluno } from '../../hooks/useDadosDoAluno'
import { AlunoLayout } from '../../layouts/AlunoLayout'
import { IndicadorAjuda } from '../../../../components/ajuda/IndicadorAjuda/IndicadorAjuda'
import {
  agruparPorAno,
  avaliacoesNoRecorte,
  bimestreDaData,
  noRecorte,
  quadroDoAno,
  resumir,
  situacao,
  type AnoLetivo,
  type LinhaDisciplina,
  type Pontos,
  type Situacao,
} from './boletimAnual'
import styles from './Boletim.module.css'

const SEM_TURMAS: BoletimTurma[] = []

/** Valor da opção "Ano todo" entre os bimestres. */
const ANO_TODO = 0

type Aba = 'boletim' | 'provas'

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'boletim', rotulo: 'Boletim' },
  { id: 'provas', rotulo: 'Tarefas e provas' },
]

const ROTULO_SITUACAO: Record<Situacao, string> = {
  'na-media': 'Na média',
  abaixo: 'Abaixo da média',
  'sem-notas': 'Sem notas',
}

const TOM_SITUACAO: Record<Situacao, 'success' | 'danger' | 'neutral'> = {
  'na-media': 'success',
  abaixo: 'danger',
  'sem-notas': 'neutral',
}

function nomeDoBimestre(numero: number): string {
  return `${numero}º bimestre`
}

/**
 * Boletim do aluno por ano letivo e bimestre (?ano=2026&bimestre=2), com a
 * agenda de tarefas e provas numa segunda aba (?aba=provas).
 */
export function Boletim() {
  const [params, setParams] = useSearchParams()
  const aba: Aba = params.get('aba') === 'provas' ? 'provas' : 'boletim'

  // O bimestre escolhido vale nas duas abas; o ano é só do boletim.
  function trocarAba(nova: Aba) {
    const novos = new URLSearchParams()
    if (nova === 'provas') novos.set('aba', 'provas')
    const bimestre = params.get('bimestre')
    if (bimestre) novos.set('bimestre', bimestre)
    setParams(novos, { replace: true })
  }

  return (
    <AlunoLayout
      titulo="Boletim"
      subtitulo={
        // Sem o controle de frequência contratado, a escola não registra chamada: não há frequência a mostrar.
        temModulo('CONTROLE_FREQUENCIA')
          ? 'Suas notas por ano e bimestre, a frequência e as tarefas e provas.'
          : 'Suas notas por ano e bimestre e as tarefas e provas.'
      }
    >
      <Abas rotulo="Boletim" itens={ABAS} ativa={aba} onTrocar={trocarAba} painelId="painel-boletim" />

      <section id="painel-boletim" role="tabpanel" aria-labelledby={`aba-${aba}`} className={styles.painel}>
        {aba === 'boletim' ? <Notas /> : <AgendaAvaliacoes />}
      </section>
    </AlunoLayout>
  )
}

function Notas() {
  const { dados: turmas, carregando, erro, recarregar } = useDadosDoAluno(buscarBoletim, SEM_TURMAS)
  const [params, setParams] = useSearchParams()
  const anos = useMemo(() => agruparPorAno(turmas), [turmas])

  if (carregando) {
    return (
      <Estado tipo="carregando" className={styles.estado}>
        Carregando seu boletim…
      </Estado>
    )
  }

  if (erro) {
    return (
      <Estado tipo="erro" className={styles.estado} onTentarDeNovo={recarregar}>
        {erro}
      </Estado>
    )
  }

  if (anos.length === 0) {
    return (
      <Estado
        tipo="vazio"
        className={styles.estado}
        titulo="Você ainda não está matriculado em nenhuma turma."
      >
        Assim que a secretaria fizer sua matrícula, o boletim aparece aqui.
      </Estado>
    )
  }

  // Sem escolha na URL: o ano que o aluno está cursando, senão o mais recente.
  const ano = anos.find((a) => a.chave === params.get('ano')) ?? anos.find((a) => a.emCurso) ?? anos[0]
  const pedido = Number(params.get('bimestre'))
  const bimestre = ano.bimestres.some((b) => b.numero === pedido) ? pedido : null

  function escolher(mudancas: Record<string, string | null>) {
    const novos = new URLSearchParams(params)
    for (const [chave, valor] of Object.entries(mudancas)) {
      if (valor === null) novos.delete(chave)
      else novos.set(chave, valor)
    }
    setParams(novos, { replace: true })
  }

  return (
    <BoletimDoAno
      key={ano.chave}
      anos={anos}
      ano={ano}
      bimestre={bimestre}
      onAno={(chave) => escolher({ ano: chave, bimestre: null })}
      onBimestre={(numero) => escolher({ bimestre: numero === null ? null : String(numero) })}
    />
  )
}

type BoletimDoAnoProps = {
  anos: AnoLetivo[]
  ano: AnoLetivo
  /** Nulo: o ano todo. */
  bimestre: number | null
  onAno: (chave: string) => void
  onBimestre: (numero: number | null) => void
}

function BoletimDoAno({ anos, ano, bimestre, onAno, onBimestre }: BoletimDoAnoProps) {
  const comFrequencia = temModulo('CONTROLE_FREQUENCIA')
  const linhas = useMemo(() => quadroDoAno(ano), [ano])
  const resumo = resumir(ano, linhas, bimestre)
  const bimestreDeHoje = bimestreDaData(ano, hojeIso())
  const textoDoRecorte = bimestre === null ? `no ano de ${ano.rotulo}` : `no ${nomeDoBimestre(bimestre)}`
  const percentual = aproveitamento(resumo.pontos.obtidos, resumo.pontos.avaliados)

  return (
    <>
      <section className={styles.cabecalho} aria-label="Ano letivo e bimestre">
        <div className={styles.cabecalhoTopo}>
          <div>
            <span className={styles.sobretitulo}>Boletim escolar</span>
            <h2 className={styles.anoTitulo}>{ano.rotulo}</h2>
            <ul className={styles.turmas} aria-label="Turmas do ano">
              {ano.turmas.map((turma) => (
                <li key={turma.turmaId}>
                  <span>
                    <strong>{turma.turmaNome}</strong> · {turma.cursoNome} · {turma.periodoLetivoNome}
                  </span>
                  {turma.situacaoMatricula !== 'ATIVA' && (
                    <Badge tone="neutral">{ROTULOS_STATUS_MATRICULA[turma.situacaoMatricula]}</Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
          {anos.length > 1 && (
            <Campo label="Ano letivo" className={styles.campoAno}>
              {(campo) => (
                <Select
                  {...campo}
                  opcoes={anos.map((a) => ({ valor: a.chave, rotulo: a.emCurso ? `${a.rotulo} (atual)` : a.rotulo }))}
                  valor={ano.chave}
                  onChange={onAno}
                />
              )}
            </Campo>
          )}
        </div>

        {ano.bimestres.length > 0 && (
          <Opcoes
            rotulo="Ver o boletim de"
            opcoes={[
              {
                valor: ANO_TODO,
                rotulo: 'Ano todo',
                detalhe: `${ano.bimestres.length} ${plural(ano.bimestres.length, 'bimestre', 'bimestres')}`,
              },
              ...ano.bimestres.map((b) => ({
                valor: b.numero,
                rotulo: nomeDoBimestre(b.numero),
                detalhe: `${formatarDiaMes(b.inicio)} a ${formatarDiaMes(b.fim)}${bimestreDeHoje === b.numero ? ' · agora' : ''}`,
              })),
            ]}
            valor={bimestre ?? ANO_TODO}
            onChange={(numero) => onBimestre(numero === ANO_TODO ? null : numero)}
          />
        )}
      </section>

      <StatCards rotulo="Resumo do boletim">
        <StatCard
          label="Aproveitamento"
          value={percentual === null ? '—' : `${percentual}%`}
          descricao={
            percentual === null
              ? `Sem notas lançadas ${textoDoRecorte}`
              : `${formatarPontos(resumo.pontos.obtidos)} de ${formatarPontos(resumo.pontos.avaliados)} pontos avaliados`
          }
          alerta={percentual !== null && !atingiuMedia(resumo.pontos.obtidos, resumo.pontos.avaliados)}
        />
        {comFrequencia && (
          <StatCard
            label="Frequência"
            value={resumo.frequencia === null ? '—' : formatarPercentual(resumo.frequencia.percentualFrequencia)}
            descricao={textoFrequencia(resumo.frequencia)}
            alerta={resumo.frequencia?.alertaFaltas}
          />
        )}
        <StatCard
          label="Abaixo da média"
          value={resumo.abaixoDaMedia.length}
          descricao={
            resumo.abaixoDaMedia.length === 0
              ? resumo.pontos.avaliados === 0
                ? 'Nenhuma nota ainda'
                : 'Todas na média'
              : resumo.abaixoDaMedia.map((l) => l.nome).join(', ')
          }
          alerta={resumo.abaixoDaMedia.length > 0}
        />
        <StatCard
          label="Avaliações com nota"
          value={`${resumo.avaliacoesComNota} de ${resumo.avaliacoes}`}
          descricao="Provas, trabalhos e tarefas"
        />
      </StatCards>

      <QuadroDeNotas ano={ano} linhas={linhas} bimestre={bimestre} />

      <p className={styles.regras}>
        <strong>Regras de aprovação:</strong> média mínima de {formatarPontos(PERCENTUAL_APROVACAO * 100)}% dos pontos
        {comFrequencia && <> e limite de {formatarPontos(ano.limiteFaltasPercentual)}% de faltas nas aulas dadas</>}. A
        nota de cada bimestre é a soma das avaliações com data dentro dele.
      </p>

      <IndicadorAjuda>Alguma nota ou falta parece errada? Veja como falar com a escola</IndicadorAjuda>
    </>
  )
}

function textoFrequencia(frequencia: FrequenciaBoletim | null): string {
  if (frequencia === null) return 'Sem aulas registradas ainda'
  const { faltas, totalAulas, alertaFaltas } = frequencia
  return `${faltas} ${plural(faltas, 'falta', 'faltas')} em ${totalAulas} ${plural(totalAulas, 'aula', 'aulas')}${alertaFaltas ? ' · acima do limite de faltas' : ''}`
}

type QuadroDeNotasProps = {
  ano: AnoLetivo
  linhas: LinhaDisciplina[]
  bimestre: number | null
}

/** O boletim em si: uma linha por disciplina, uma coluna por bimestre, e as avaliações ao abrir a linha. */
function QuadroDeNotas({ ano, linhas, bimestre }: QuadroDeNotasProps) {
  const [abertas, setAbertas] = useState<Set<number>>(() => new Set())
  const todasAbertas = linhas.length > 0 && linhas.every((l) => abertas.has(l.disciplinaId))
  const comFrequencia = temModulo('CONTROLE_FREQUENCIA')
  const colunas = ano.bimestres.length + (comFrequencia ? 4 : 3)

  function alternar(id: number) {
    setAbertas((atual) => {
      const nova = new Set(atual)
      if (nova.has(id)) nova.delete(id)
      else nova.add(id)
      return nova
    })
  }

  return (
    <section aria-labelledby="titulo-quadro">
      <header className={styles.quadroTopo}>
        <div>
          <h2 id="titulo-quadro" className={styles.quadroTitulo}>
            Quadro de notas
          </h2>
          <p className={styles.quadroDica}>Toque numa disciplina para ver as provas, trabalhos e tarefas.</p>
        </div>
        <div className={styles.quadroAcoes}>
          <ul className={styles.legenda} aria-label="Legenda">
            <li>
              <span className={styles['na-media']} aria-hidden="true" /> Na média
            </li>
            <li>
              <span className={styles.abaixo} aria-hidden="true" /> Abaixo da média
            </li>
            <li>
              <span className={styles['sem-notas']} aria-hidden="true" /> Sem nota
            </li>
          </ul>
          {linhas.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAbertas(todasAbertas ? new Set() : new Set(linhas.map((l) => l.disciplinaId)))}
            >
              {todasAbertas ? 'Fechar todas' : 'Abrir todas'}
            </Button>
          )}
        </div>
      </header>

      {linhas.length === 0 ? (
        <Estado tipo="vazio" className={styles.estado}>
          A grade deste ano ainda não tem disciplinas.
        </Estado>
      ) : (
        <Moldura>
          <Tabela larguraMinima={340 + colunas * 75}>
            <thead>
              <tr>
                <th scope="col">Disciplina</th>
                {ano.bimestres.map((b) => (
                  <th
                    key={b.numero}
                    scope="col"
                    className={`${t.numero} ${bimestre === b.numero ? styles.colAtiva : ''}`}
                  >
                    {b.numero}º bim.
                  </th>
                ))}
                <th scope="col" className={`${t.numero} ${bimestre === null ? styles.colAtiva : ''}`}>
                  Total
                </th>
                {comFrequencia && (
                  <th scope="col" className={t.numero}>
                    Frequência
                  </th>
                )}
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((linha) => {
                const aberta = abertas.has(linha.disciplinaId)
                const doRecorte = noRecorte(linha, bimestre)
                const idDetalhe = `avaliacoes-${linha.disciplinaId}`
                const sit = situacao(doRecorte)
                return (
                  <Fragment key={linha.disciplinaId}>
                    <tr>
                      <th scope="row">
                        <button
                          type="button"
                          className={styles.disciplina}
                          aria-expanded={aberta}
                          aria-controls={idDetalhe}
                          onClick={() => alternar(linha.disciplinaId)}
                        >
                          <span>
                            <span>{linha.nome}</span>
                            <span className={t.subtexto}>{linha.professorNome ?? 'Professor a definir'}</span>
                          </span>
                          <Icon name="chevronDown" size={16} className={styles.seta} />
                        </button>
                      </th>
                      {ano.bimestres.map((b) => (
                        <CelulaNota
                          key={b.numero}
                          rotulo={`${b.numero}º bim.`}
                          pontos={noRecorte(linha, b.numero)}
                          ativa={bimestre === b.numero}
                        />
                      ))}
                      <CelulaNota rotulo="Total" pontos={linha.total} ativa={bimestre === null} />
                      {comFrequencia && (
                        <td data-rotulo="Frequência" className={t.numero}>
                          <CelulaFrequencia frequencia={doRecorte.frequencia} />
                        </td>
                      )}
                      <td data-rotulo="Situação">
                        <span className={styles.situacao}>
                          <Badge tone={TOM_SITUACAO[sit]}>{ROTULO_SITUACAO[sit]}</Badge>
                          {comFrequencia && doRecorte.frequencia?.alertaFaltas && (
                            <Badge tone="danger" icon="alert">
                              Faltas acima do limite
                            </Badge>
                          )}
                        </span>
                      </td>
                    </tr>
                    {aberta && (
                      <tr id={idDetalhe} className={styles.detalhe}>
                        <td colSpan={colunas}>
                          <DetalheDisciplina linha={linha} bimestre={bimestre} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </Tabela>
        </Moldura>
      )}
    </section>
  )
}

type CelulaNotaProps = {
  rotulo: string
  pontos: Pontos
  ativa: boolean
}

/** Nota de um bimestre (ou do ano): pontos obtidos sobre os avaliados, na cor da situação. */
function CelulaNota({ rotulo, pontos, ativa }: CelulaNotaProps) {
  const sit = situacao(pontos)
  return (
    <td data-rotulo={rotulo} className={`${t.numero} ${ativa ? styles.colAtiva : ''}`}>
      {pontos.distribuidos === 0 ? (
        <span className={t.secundario} title="Nenhuma avaliação">
          —
        </span>
      ) : sit === 'sem-notas' ? (
        <span className={`${styles.nota} ${styles['sem-notas']}`} title="Avaliações ainda sem nota">
          <strong>—</strong> <small>{formatarPontos(pontos.distribuidos)} pts</small>
        </span>
      ) : (
        <span className={`${styles.nota} ${styles[sit]}`}>
          <strong>{formatarPontos(pontos.obtidos)}</strong> <small>de {formatarPontos(pontos.avaliados)}</small>
        </span>
      )}
    </td>
  )
}

function CelulaFrequencia({ frequencia }: { frequencia: FrequenciaBoletim | null }) {
  if (frequencia === null) return <span className={t.secundario}>Sem aulas</span>
  return (
    <span className={styles.frequencia}>
      <strong className={frequencia.alertaFaltas ? styles.abaixo : undefined}>
        {formatarPercentual(frequencia.percentualFrequencia)}
      </strong>
      <span className={t.subtexto}>
        {frequencia.faltas} {plural(frequencia.faltas, 'falta', 'faltas')} em {frequencia.totalAulas}
      </span>
    </span>
  )
}

/** As avaliações da disciplina no recorte, com a nota e quanto valiam. */
function DetalheDisciplina({ linha, bimestre }: { linha: LinhaDisciplina; bimestre: number | null }) {
  const avaliacoes = avaliacoesNoRecorte(linha, bimestre)
  const pontos = noRecorte(linha, bimestre)
  const pendentes = pontos.distribuidos - pontos.avaliados

  return (
    <div className={styles.detalheConteudo}>
      <div className={styles.detalheTopo}>
        <strong>
          {bimestre === null ? 'Avaliações do ano' : `Avaliações do ${nomeDoBimestre(bimestre)}`} · {linha.nome}
        </strong>
        <span>
          {formatarPontos(pontos.distribuidos)} pts distribuídos
          {pendentes > 0 && ` · ${formatarPontos(pendentes)} ainda sem nota`}
        </span>
      </div>
      {avaliacoes.length === 0 ? (
        <PainelVazio>
          {bimestre === null ? 'Nenhuma avaliação cadastrada ainda.' : 'Nenhuma avaliação neste bimestre.'}
        </PainelVazio>
      ) : (
        <Lista>
          {avaliacoes.map((avaliacao) => (
            <ItemAvaliacao key={avaliacao.id} avaliacao={avaliacao} mostrarBimestre={bimestre === null} />
          ))}
        </Lista>
      )}
    </div>
  )
}

function ItemAvaliacao({ avaliacao, mostrarBimestre }: { avaliacao: AvaliacaoDoAluno; mostrarBimestre: boolean }) {
  const comNota = avaliacao.nota !== null
  const sit: Situacao = !comNota ? 'sem-notas' : atingiuMedia(avaliacao.nota!, avaliacao.valor) ? 'na-media' : 'abaixo'
  const data = formatarDiaMes(avaliacao.data)

  return (
    <ItemLista
      inicio={<span aria-label={`Data: ${data}`}>{data}</span>}
      titulo={avaliacao.titulo}
      detalhe={[
        ROTULOS_TIPO_AVALIACAO[avaliacao.tipo],
        mostrarBimestre && avaliacao.bimestre !== null && `${avaliacao.bimestre}º bim.`,
      ]
        .filter(Boolean)
        .join(' · ')}
      fim={
        <span className={`${styles.nota} ${styles[sit]}`}>
          <strong>{comNota ? formatarPontos(avaliacao.nota!) : '—'}</strong>{' '}
          <small>de {formatarPontos(avaliacao.valor)}</small>
        </span>
      }
    >
      {avaliacao.observacao && <span className={styles.observacao}>{avaliacao.observacao}</span>}
    </ItemLista>
  )
}
