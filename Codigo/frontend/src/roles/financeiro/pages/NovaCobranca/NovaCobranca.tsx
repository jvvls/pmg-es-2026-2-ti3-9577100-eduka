import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Aviso } from '../../../../components/ui/Aviso/Aviso'
import { Button } from '../../../../components/ui/Button/Button'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { Opcoes } from '../../../../components/ui/Filtros/Filtros'
import filtrosCss from '../../../../components/ui/Filtros/Filtros.module.css'
import { Icon } from '../../../../components/ui/Icon/Icon'
import { LinkVoltar } from '../../../../components/ui/LinkVoltar/LinkVoltar'
import { Moldura } from '../../../../components/ui/Tabela/Tabela'
import campoCss from '../../../../components/formulario/Campo/Campo.module.css'
import { CampoData } from '../../../../components/formulario/CampoData/CampoData'
import { AcoesFormulario, SecaoFormulario } from '../../../../components/formulario/Formulario/Formulario'
import formularioCss from '../../../../components/formulario/Formulario/Formulario.module.css'
import { Select } from '../../../../components/formulario/Select/Select'
import { ConfirmarSaida } from '../../../../components/modal/Modal/Modal'
import { useAlterado } from '../../../../hooks/useAlterado'
import { useCarregamento } from '../../../../hooks/useCarregamento'
import { useConfirmarSaida } from '../../../../hooks/useConfirmarSaida'
import { useRotasFinanceiras } from '../../../../routes/areas'
import { type EstadoCobrancaCriada } from '../../../../routes/paths'
import { ApiError } from '../../../../services/api'
import { criarCobranca } from '../../../../services/financeiro/cobrancaService'
import { listarAlunos, listarMatriculas } from '../../../../services/academico/matriculaService'
import type { AlunoResumo } from '../../../../types/pessoas/aluno'
import { ROTULOS_TIPO_COBRANCA, type TipoCobranca } from '../../../../types/financeiro/cobranca'
import type { Matricula } from '../../../../types/academico/matricula'
import { hojeIso } from '../../../../utils/formatters'
import { FinanceiroLayout } from '../../layouts/FinanceiroLayout'
import styles from './NovaCobranca.module.css'

const TIPOS_COBRANCA: TipoCobranca[] = ['MENSALIDADE', 'MATRICULA', 'MATERIAL', 'OUTRO']

/** Alunos exibidos de uma vez; os demais aparecem pela busca. */
const LIMITE_ALUNOS = 12

/** Campo que a validação recusou, com o id do controle que recebe o foco. */
type CampoCobranca = 'aluno' | 'matricula' | 'valor' | 'vencimento' | 'descricao'

const IDS: Record<CampoCobranca, string> = {
  aluno: 'buscaAlunoInput',
  matricula: 'matriculaInput',
  valor: 'valorInput',
  vencimento: 'vencimentoInput',
  descricao: 'descricaoInput',
}

const ERRO_ID = 'erroNovaCobranca'

const SEM_MATRICULAS: Matricula[] = []

/** Escolha de quem tem mais de uma matrícula e cobra algo que não é de nenhuma delas. */
const AVULSA = 'AVULSA'

/** Descrição sugerida para o tipo, com o mês e o ano de hoje. */
function descricaoSugerida(tipo: TipoCobranca): string {
  const [ano, mes] = hojeIso().split('-').map(Number)
  switch (tipo) {
    case 'MENSALIDADE': {
      const nomeMes = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long' })
      return `Mensalidade de ${nomeMes} de ${ano}`
    }
    case 'MATRICULA':
      return `Taxa de matrícula ${ano}`
    case 'MATERIAL':
      return `Material didático ${ano}`
    case 'OUTRO':
      return 'Outras taxas e serviços escolares'
  }
}

export function NovaCobranca() {
  const navigate = useNavigate()
  const rotas = useRotasFinanceiras()
  const [searchParams] = useSearchParams()

  const [alunos, setAlunos] = useState<AlunoResumo[]>([])
  const [carregandoAlunos, setCarregandoAlunos] = useState(true)
  const [erroAlunos, setErroAlunos] = useState<string | null>(null)
  // Cada incremento busca a lista de alunos de novo ("Tentar novamente").
  const [tentativaAlunos, setTentativaAlunos] = useState(0)
  const [buscaAluno, setBuscaAluno] = useState('')
  // ?aluno={id}: vem da aba Financeiro do aluno (IU18) com ele já escolhido. Se ele
  // não estiver entre os alunos que podem receber cobrança, nada fica escolhido.
  const [alunoSelecionadoId, setAlunoSelecionadoId] = useState<string | null>(() => searchParams.get('aluno'))
  const [matriculaEscolhida, setMatriculaEscolhida] = useState('')
  const [tipoCobranca, setTipoCobranca] = useState<TipoCobranca>('MENSALIDADE')
  const [valor, setValor] = useState('')
  const [dataVencimento, setDataVencimento] = useState('')
  const [descricao, setDescricao] = useState(() => descricaoSugerida('MENSALIDADE'))
  // Depois que o usuário escreve a própria descrição, trocar o tipo não a apaga.
  const [descricaoPersonalizada, setDescricaoPersonalizada] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [campoInvalido, setCampoInvalido] = useState<CampoCobranca | null>(null)

  const { setPendente, ...saida } = useConfirmarSaida()
  const alterado = useAlterado({
    alunoSelecionadoId,
    matriculaEscolhida,
    tipoCobranca,
    valor,
    dataVencimento,
    descricao,
  })
  useEffect(() => setPendente(alterado), [alterado, setPendente])

  useEffect(() => {
    const controller = new AbortController()
    setCarregandoAlunos(true)
    setErroAlunos(null)
    listarAlunos(controller.signal)
      // O anonimizado saiu da escola: não recebe cobrança nova.
      .then((lista) => setAlunos(lista.filter((a) => a.situacao !== 'ANONIMIZADO')))
      .catch(() => {
        if (!controller.signal.aborted) setErroAlunos('Não foi possível carregar os alunos da escola.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setCarregandoAlunos(false)
      })
    return () => controller.abort()
  }, [tentativaAlunos])

  const alunosFiltrados = useMemo(() => {
    const termo = buscaAluno.trim().toLowerCase()
    if (!termo) return alunos
    return alunos.filter(
      (a) => a.nome.toLowerCase().includes(termo) || a.matricula.toLowerCase().includes(termo),
    )
  }, [alunos, buscaAluno])
  const alunosVisiveis = alunosFiltrados.slice(0, LIMITE_ALUNOS)

  const alunoSelecionado = useMemo(
    () => alunos.find((a) => a.id === alunoSelecionadoId) ?? null,
    [alunos, alunoSelecionadoId],
  )

  const buscarMatriculas = useCallback(
    (signal: AbortSignal) => listarMatriculas({ alunoId: alunoSelecionadoId ?? '' }, signal),
    [alunoSelecionadoId],
  )
  const {
    dados: matriculasDoAluno,
    carregando: carregandoMatriculas,
    erro: erroMatriculas,
    recarregar: recarregarMatriculas,
  } = useCarregamento<Matricula[]>(
    // Só depois de achar o aluno na lista: o id do ?aluno= pode ser de quem não recebe cobrança.
    alunoSelecionado ? buscarMatriculas : null,
    SEM_MATRICULAS,
    'Não foi possível carregar as matrículas do aluno.',
  )
  // Com uma matrícula só, o backend já liga a cobrança a ela; com mais de uma, quem cobra escolhe.
  const matriculasAtivas = matriculasDoAluno.filter((m) => m.status === 'ATIVA')
  const precisaEscolherMatricula = matriculasAtivas.length > 1

  /** Mostra o erro, marca o campo e leva o foco até ele. */
  function recusar(campo: CampoCobranca, mensagem: string) {
    setErro(mensagem)
    setCampoInvalido(campo)
    document.getElementById(IDS[campo])?.focus()
  }

  /** Ao corrigir o campo recusado, a mensagem sai. */
  function corrigiu(campo: CampoCobranca) {
    if (campoInvalido !== campo) return
    setErro(null)
    setCampoInvalido(null)
  }

  /** Atributos de acessibilidade do controle, conforme a validação. */
  function invalidez(campo: CampoCobranca) {
    const invalido = campoInvalido === campo
    return { 'aria-invalid': invalido, 'aria-describedby': invalido ? ERRO_ID : undefined }
  }

  /** A mensagem do campo recusado, junto dele. */
  function erroDo(campo: CampoCobranca) {
    if (campoInvalido !== campo) return null
    return (
      <span id={ERRO_ID} className={`${campoCss.error} ${campo === 'aluno' ? styles.largo : ''}`} role="alert">
        {erro}
      </span>
    )
  }

  function handleSelecionarAluno(id: string) {
    setAlunoSelecionadoId(id)
    setMatriculaEscolhida('')
    corrigiu('aluno')
    corrigiu('matricula')
  }

  function handleSelecionarTipo(tipo: TipoCobranca) {
    setTipoCobranca(tipo)
    if (!descricaoPersonalizada) setDescricao(descricaoSugerida(tipo))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setCampoInvalido(null)

    if (!alunoSelecionado) {
      recusar('aluno', 'Selecione o aluno que vai receber a cobrança.')
      return
    }

    if (carregandoMatriculas || erroMatriculas) {
      recusar('aluno', 'Aguarde carregar as matrículas do aluno.')
      return
    }

    if (precisaEscolherMatricula && !matriculaEscolhida) {
      recusar('matricula', 'Este aluno tem mais de uma matrícula: escolha a que recebe a cobrança.')
      return
    }

    const valorLimpo = valor.replace(/\./g, '').replace(',', '.')
    const valorNumerico = parseFloat(valorLimpo)

    if (isNaN(valorNumerico) || valorNumerico <= 0) {
      recusar('valor', 'Informe um valor maior que zero (ex.: 890,00).')
      return
    }

    if (!dataVencimento) {
      recusar('vencimento', 'Informe a data de vencimento.')
      return
    }

    if (!descricao.trim()) {
      recusar('descricao', 'Informe a descrição da cobrança.')
      return
    }

    setIsSubmitting(true)
    try {
      await criarCobranca({
        alunoId: alunoSelecionado.id,
        matriculaId: matriculaEscolhida && matriculaEscolhida !== AVULSA ? matriculaEscolhida : undefined,
        valor: valorNumerico,
        dataVencimento,
        descricao: descricao.trim(),
        tipo: tipoCobranca,
      })

      const estado: EstadoCobrancaCriada = {
        cobrancaCriada: `Cobrança "${descricao.trim()}" criada para ${alunoSelecionado.nome}.`,
      }
      saida.liberar()
      navigate(rotas.cobrancas, { state: estado })
    } catch (e) {
      setErro(
        e instanceof ApiError
          ? (e.detalhe ?? e.message)
          : 'Ocorreu um erro ao gerar a cobrança. Tente novamente.',
      )
      setIsSubmitting(false)
    }
  }

  return (
    <FinanceiroLayout
      titulo="Nova cobrança"
      subtitulo="Preencha os dados abaixo para gerar a cobrança do aluno."
      voltar={<LinkVoltar to={rotas.cobrancas}>Voltar</LinkVoltar>}
    >
      <form onSubmit={handleSubmit} className={formularioCss.formulario} noValidate>
        <SecaoFormulario titulo="Aluno">
          <label className={`${filtrosCss.busca} ${styles.busca}`}>
            <Icon name="search" size={16} />
            <input
              id={IDS.aluno}
              type="search"
              placeholder="Procurar pelo nome ou pela matrícula"
              aria-label="Procurar aluno pelo nome ou pela matrícula"
              value={buscaAluno}
              onChange={(e) => setBuscaAluno(e.target.value)}
              {...invalidez('aluno')}
            />
          </label>
          {erroDo('aluno')}

          {alunoSelecionado && (
            <p className={styles.largo} aria-live="polite">
              Aluno selecionado: <strong>{alunoSelecionado.nome}</strong> · Matrícula {alunoSelecionado.matricula}
            </p>
          )}

          {!erroAlunos && (
            <Moldura className={styles.largo}>
              {carregandoAlunos ? (
                <Estado tipo="carregando">Carregando alunos…</Estado>
              ) : alunosFiltrados.length === 0 ? (
                <Estado tipo="vazio">
                  {alunos.length === 0 ? 'Nenhum aluno cadastrado na escola.' : 'Nenhum aluno encontrado para a busca.'}
                </Estado>
              ) : (
                <div className={styles.alunos} role="group" aria-label="Aluno">
                  {alunosVisiveis.map((aluno) => (
                    <button
                      key={aluno.id}
                      type="button"
                      aria-pressed={alunoSelecionado?.id === aluno.id}
                      className={styles.aluno}
                      onClick={() => handleSelecionarAluno(aluno.id)}
                    >
                      <span className={styles.alunoNome}>{aluno.nome}</span>
                      <span className={styles.alunoDetalhe}>Matrícula {aluno.matricula}</span>
                    </button>
                  ))}
                </div>
              )}
            </Moldura>
          )}

          {!carregandoAlunos && erroAlunos && (
            <Moldura className={styles.largo}>
              <Estado tipo="erro" onTentarDeNovo={() => setTentativaAlunos((n) => n + 1)}>
                {erroAlunos}
              </Estado>
            </Moldura>
          )}

          {!carregandoAlunos && !erroAlunos && alunosFiltrados.length > LIMITE_ALUNOS && (
            <p className={`${styles.largo} ${styles.ajuda}`}>
              Mostrando {LIMITE_ALUNOS} de {alunosFiltrados.length} alunos. Procure pelo nome ou pela matrícula para
              encontrar os demais.
            </p>
          )}

          {erroMatriculas && (
            <Moldura className={styles.largo}>
              <Estado tipo="erro" onTentarDeNovo={recarregarMatriculas}>
                {erroMatriculas}
              </Estado>
            </Moldura>
          )}

          {precisaEscolherMatricula && (
            <div className={`${campoCss.field} ${styles.largo}`}>
              <label htmlFor={IDS.matricula} className={campoCss.label}>
                Matrícula que recebe a cobrança
              </label>
              <Select
                id={IDS.matricula}
                className={campoCss.control}
                aria-label="Matrícula que recebe a cobrança"
                placeholder="Selecione a matrícula"
                valor={matriculaEscolhida}
                onChange={(escolhida) => {
                  setMatriculaEscolhida(escolhida)
                  corrigiu('matricula')
                }}
                opcoes={[
                  ...matriculasAtivas.map((m) => ({ valor: m.id, rotulo: `${m.cursoNome} · ${m.turmaNome}` })),
                  { valor: AVULSA, rotulo: 'Cobrança avulsa (sem curso)' },
                ]}
                {...invalidez('matricula')}
              />
              {erroDo('matricula')}
            </div>
          )}
        </SecaoFormulario>

        <SecaoFormulario titulo="Tipo de cobrança">
          <div className={styles.largo}>
            <Opcoes
              rotulo="Tipo de cobrança"
              opcoes={TIPOS_COBRANCA.map((tipo) => ({ valor: tipo, rotulo: ROTULOS_TIPO_COBRANCA[tipo] }))}
              valor={tipoCobranca}
              onChange={handleSelecionarTipo}
            />
          </div>
        </SecaoFormulario>

        <SecaoFormulario titulo="Dados da cobrança">
          <div className={campoCss.field}>
            <label htmlFor={IDS.valor} className={campoCss.label}>
              Valor
            </label>
            <div className={styles.moeda}>
              <span className={styles.cifrao}>R$</span>
              <input
                id={IDS.valor}
                type="text"
                inputMode="decimal"
                className={`${campoCss.control} ${styles.valor}`}
                value={valor}
                onChange={(e) => {
                  setValor(e.target.value.replace(/^R\$\s*/, ''))
                  corrigiu('valor')
                }}
                placeholder="0,00"
                required
                {...invalidez('valor')}
              />
            </div>
            {erroDo('valor')}
          </div>

          <div className={campoCss.field}>
            <label htmlFor={IDS.vencimento} className={campoCss.label}>
              Vencimento
            </label>
            <CampoData
              id={IDS.vencimento}
              className={campoCss.control}
              valor={dataVencimento}
              onChange={(data) => {
                setDataVencimento(data)
                corrigiu('vencimento')
              }}
              required
              {...invalidez('vencimento')}
            />
            {erroDo('vencimento')}
          </div>

          <div className={`${campoCss.field} ${styles.largo}`}>
            <label htmlFor={IDS.descricao} className={campoCss.label}>
              Descrição
            </label>
            <input
              id={IDS.descricao}
              type="text"
              className={campoCss.control}
              value={descricao}
              onChange={(e) => {
                setDescricao(e.target.value)
                setDescricaoPersonalizada(e.target.value.trim() !== '')
                corrigiu('descricao')
              }}
              placeholder="Ex: Mensalidade de outubro de 2026"
              required
              {...invalidez('descricao')}
            />
            {erroDo('descricao')}
          </div>
        </SecaoFormulario>

        {/* O envio do PDF ainda não existe no backend. */}
        <SecaoFormulario titulo="Boleto">
          <div className={styles.largo}>
            <p>Anexar o PDF do boleto: em breve</p>
            <p className={styles.ajuda}>
              Por enquanto a cobrança é criada sem arquivo. O aluno paga com PIX ou boleto gerado na tela Pagamentos.
            </p>
          </div>
        </SecaoFormulario>

        {erro && !campoInvalido && (
          <Aviso tom="erro" className={styles.aviso}>
            {erro}
          </Aviso>
        )}

        <AcoesFormulario>
          <Button onClick={() => navigate(rotas.cobrancas)} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Criando…' : 'Criar cobrança'}
          </Button>
        </AcoesFormulario>
      </form>

      {saida.confirmando && (
        <ConfirmarSaida onContinuar={saida.continuarEditando} onSair={saida.descartar}>
          A cobrança preenchida ainda não foi criada e será perdida.
        </ConfirmarSaida>
      )}
    </FinanceiroLayout>
  )
}
