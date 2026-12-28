import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { Opcoes } from '../../../../components/ui/Filtros/Filtros'
import { ItemLista, Lista } from '../../../../components/ui/Lista/Lista'
import { listarMinhasAvaliacoes } from '../../../../services/portal/portalAlunoService'
import { ROTULOS_TIPO_AVALIACAO, type AvaliacaoDoAluno } from '../../../../types/portal/portalAluno'
import { formatarPontos, hojeIso, plural } from '../../../../utils/formatters'
import { atingiuMedia } from '../../../professor/notas'
import { useDadosDoAluno } from '../../hooks/useDadosDoAluno'
import { agruparPorDia, contarPorTipo, diaPorExtenso, diasAte, quando } from './agenda'
import styles from './AgendaAvaliacoes.module.css'

const NENHUMA: AvaliacaoDoAluno[] = []

/** Valor da opção "Todos" no filtro de bimestre. */
const TODOS = 0

/**
 * Aba "Tarefas e provas" do boletim: o que vem pela frente e o que já foi
 * feito, de todos os bimestres ou de um só (?bimestre=3, o mesmo parâmetro da
 * aba Boletim).
 */
export function AgendaAvaliacoes() {
  const { dados: avaliacoes, carregando, erro, recarregar } = useDadosDoAluno(listarMinhasAvaliacoes, NENHUMA)
  const [params, setParams] = useSearchParams()

  // Só os bimestres que têm avaliação; período sem datas não tem bimestre.
  const bimestres = [...new Set(avaliacoes.map((a) => a.bimestre).filter((n): n is number => n !== null))].sort(
    (a, b) => a - b,
  )
  const pedido = Number(params.get('bimestre'))
  const bimestre = bimestres.includes(pedido) ? pedido : null
  const doRecorte = bimestre === null ? avaliacoes : avaliacoes.filter((a) => a.bimestre === bimestre)

  // O backend já manda por data; as realizadas aparecem da mais recente para trás.
  const hoje = hojeIso()
  const proximas = doRecorte.filter((a) => a.data >= hoje)
  const realizadas = doRecorte.filter((a) => a.data < hoje).reverse()
  const noRecorte = bimestre === null ? '' : ` no ${bimestre}º bimestre`

  function escolher(numero: number) {
    const novos = new URLSearchParams(params)
    if (numero === TODOS) novos.delete('bimestre')
    else novos.set('bimestre', String(numero))
    setParams(novos, { replace: true })
  }

  if (carregando) {
    return (
      <Estado tipo="carregando" className={styles.estado}>
        Carregando suas avaliações…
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

  if (avaliacoes.length === 0) {
    return (
      <Estado tipo="vazio" className={styles.estado} titulo="Nenhuma prova ou tarefa marcada.">
        Quando os professores cadastrarem avaliações, elas aparecem aqui.
      </Estado>
    )
  }

  return (
    <>
      {bimestres.length > 0 && (
        <Opcoes
          rotulo="Filtrar por bimestre"
          opcoes={[
            { valor: TODOS, rotulo: 'Todos', quantidade: avaliacoes.length },
            ...bimestres.map((numero) => ({
              valor: numero,
              rotulo: `${numero}º bimestre`,
              quantidade: avaliacoes.filter((a) => a.bimestre === numero).length,
            })),
          ]}
          valor={bimestre ?? TODOS}
          onChange={escolher}
        />
      )}
      <SecaoAvaliacoes
        titulo="Próximas"
        vazio={`Nada marcado daqui para frente${noRecorte}.`}
        avaliacoes={proximas}
        resumo
        mostrarBimestre={bimestre === null}
      />
      <SecaoAvaliacoes
        titulo="Já realizadas"
        vazio={`Nenhuma avaliação realizada${noRecorte} ainda.`}
        avaliacoes={realizadas}
        mostrarBimestre={bimestre === null}
      />
    </>
  )
}

type SecaoAvaliacoesProps = {
  titulo: string
  vazio: string
  avaliacoes: AvaliacaoDoAluno[]
  /** Linha com quantas provas, trabalhos e tarefas e os pontos em jogo. */
  resumo?: boolean
  /** Botão à direita do título (ex.: "Ver todas"). */
  acao?: ReactNode
  /** Falso quando a lista já é de um bimestre só. */
  mostrarBimestre?: boolean
}

/**
 * Avaliações agrupadas por dia, com quanto falta para cada dia;
 * também usado no Início do aluno.
 */
export function SecaoAvaliacoes({
  titulo,
  vazio,
  avaliacoes,
  resumo = false,
  acao,
  mostrarBimestre = true,
}: SecaoAvaliacoesProps) {
  const hoje = hojeIso()
  const dias = agruparPorDia(avaliacoes)
  const pontos = avaliacoes.reduce((soma, a) => soma + a.valor, 0)

  return (
    <section className={styles.secao} aria-label={titulo}>
      <header className={styles.secaoTopo}>
        <div>
          <h2 className={styles.secaoTitulo}>
            {titulo} <span className={styles.contador}>{avaliacoes.length}</span>
          </h2>
          {resumo && avaliacoes.length > 0 && (
            <p className={styles.resumo}>
              {contarPorTipo(avaliacoes)} · <strong>{formatarPontos(pontos)} pts</strong> em jogo
            </p>
          )}
        </div>
        {acao}
      </header>

      {avaliacoes.length === 0 ? (
        <Estado tipo="vazio" className={styles.estado}>
          {vazio}
        </Estado>
      ) : (
        <ol className={styles.dias}>
          {dias.map((dia) => {
            const faltam = diasAte(hoje, dia.data)
            return (
              <li key={dia.data}>
                <div className={styles.diaTopo}>
                  <span className={styles.diaNome}>{diaPorExtenso(dia.data)}</span>
                  <span className={`${styles.quando} ${faltam === 0 || faltam === 1 ? styles.perto : ''}`}>
                    {quando(faltam)}
                  </span>
                </div>
                <Lista>
                  {dia.avaliacoes.map((avaliacao) => (
                    <ItemAvaliacao
                      key={avaliacao.id}
                      avaliacao={avaliacao}
                      passou={faltam < 0}
                      mostrarBimestre={mostrarBimestre}
                    />
                  ))}
                </Lista>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

/** `passou`: o dia já foi; sem nota, a avaliação está esperando o professor lançar. */
type ItemAvaliacaoProps = { avaliacao: AvaliacaoDoAluno; passou: boolean; mostrarBimestre: boolean }

function ItemAvaliacao({ avaliacao, passou, mostrarBimestre }: ItemAvaliacaoProps) {
  const naMedia = avaliacao.nota !== null && atingiuMedia(avaliacao.nota, avaliacao.valor)

  return (
    <ItemLista
      titulo={
        // A disciplina em destaque: os títulos se repetem ("Prova 2") de uma matéria para outra.
        <span className={styles.titulo}>
          <span>{avaliacao.disciplinaNome}</span>
          <Badge tone="neutral">{ROTULOS_TIPO_AVALIACAO[avaliacao.tipo]}</Badge>
        </span>
      }
      detalhe={
        <>
          {avaliacao.titulo}
          {mostrarBimestre && avaliacao.bimestre !== null && <span> · {avaliacao.bimestre}º bimestre</span>}
        </>
      }
      fim={
        avaliacao.nota === null ? (
          <>
            <span className={styles.pontos}>
              <strong>{formatarPontos(avaliacao.valor)}</strong> {plural(avaliacao.valor, 'ponto', 'pontos')}
            </span>
            {passou && <span className={styles.aguardando}>sem nota</span>}
          </>
        ) : (
          <span className={styles.pontos}>
            <strong className={naMedia ? styles.naMedia : styles.abaixo}>{formatarPontos(avaliacao.nota)}</strong> de{' '}
            {formatarPontos(avaliacao.valor)}
          </span>
        )
      }
    >
      {avaliacao.descricao && <p className={styles.descricao}>{avaliacao.descricao}</p>}
    </ItemLista>
  )
}
