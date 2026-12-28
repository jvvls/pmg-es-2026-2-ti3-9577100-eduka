import { useEffect, useState, type FormEvent, type MouseEvent } from 'react'
import { Link } from 'react-router'
import iconeEduka from '../../assets/eduka-icone.svg'
import { BotaoAjudaFlutuante } from '../../components/ajuda/BotaoAjudaFlutuante/BotaoAjudaFlutuante'
import campo from '../../components/formulario/Campo/Campo.module.css'
import { Button } from '../../components/ui/Button/Button'
import { Icon } from '../../components/ui/Icon/Icon'
import { EMAIL_SUPORTE } from '../../config/suporte'
import { paths } from '../../routes/paths'
import styles from './Home.module.css'

const EMAIL_CONTATO = EMAIL_SUPORTE

// Na ordem em que as seções aparecem na página; o rótulo é o da própria seção.
const LINKS_NAV = [
  { id: 'inicio', rotulo: 'Início' },
  { id: 'perfis', rotulo: 'Perfis' },
  { id: 'recursos', rotulo: 'Recursos' },
  { id: 'como-funciona', rotulo: 'Como funciona' },
  { id: 'perguntas', rotulo: 'Dúvidas' },
  { id: 'contato', rotulo: 'Contato' },
]

// O que o Eduka faz de verdade, no lugar de números de vitrine.
const DESTAQUES = [
  { titulo: 'PIX e boleto', texto: 'Pagamento confirmado sozinho' },
  { titulo: '6 perfis de acesso', texto: 'Cada pessoa vê o que é dela' },
  { titulo: 'Chamada e notas', texto: 'Direto no celular do professor' },
  { titulo: 'LGPD', texto: 'Dados separados e rastreados' },
]

const ESPACOS = [
  { legenda: 'Sala de aula', texto: 'Chamada e notas lançadas na hora, sem papel.' },
  { legenda: 'Alunos', texto: 'Boletim, frequência e mensalidades no portal.' },
  { legenda: 'Biblioteca', texto: 'Os espaços da escola, além da sala de aula.' },
  { legenda: 'Professores', texto: 'Cada um só com as turmas que leciona.' },
  { legenda: 'Turmas', texto: 'Vagas, horários e professores de cada turma.' },
]

type Perfil = {
  nome: string
  resumo: string
  titulo: string
  itens: string[]
}

const PERFIS: Perfil[] = [
  {
    nome: 'Direção',
    resumo: 'A escola inteira num painel',
    titulo: 'Decida com os números na mão',
    itens: [
      'Recebido no mês, o que falta receber e a inadimplência',
      'Ocupação das turmas e desempenho dos alunos',
      'Equipe, plano e registro de tudo o que foi feito',
    ],
  },
  {
    nome: 'Secretaria',
    resumo: 'Alunos, turmas e matrículas',
    titulo: 'Matrícula sem planilha',
    itens: [
      'Cadastro do aluno com responsáveis e responsável financeiro',
      'Turmas, disciplinas, horários e alocação de professores',
      'Matrícula de vários alunos de uma vez, com controle de vagas',
    ],
  },
  {
    nome: 'Financeiro',
    resumo: 'Cobranças, despesas e relatórios',
    titulo: 'O caixa da escola em dia',
    itens: [
      'Cobranças por PIX e boleto, confirmadas automaticamente',
      'Despesas por categoria e relatórios com exportação em CSV',
      'Aviso dos alunos com risco de atrasar, com o motivo',
    ],
  },
  {
    nome: 'Professor',
    resumo: 'Turmas, chamada e notas',
    titulo: 'Menos papel, mais aula',
    itens: [
      'Aulas da semana com a chamada a um toque',
      'Avaliações com rascunho antes de publicar as notas',
      'Lista de alunos e horário de cada turma',
    ],
  },
  {
    nome: 'Aluno e família',
    resumo: 'Boletim e mensalidades',
    titulo: 'Tudo da vida escolar no bolso',
    itens: [
      'Boletim com notas, frequência e alerta de faltas',
      'Agenda de provas e tarefas',
      'Mensalidade paga por PIX ou boleto, com comprovante',
    ],
  },
]

const RECURSOS = [
  {
    titulo: 'Cobrança que se resolve sozinha',
    texto:
      'A família paga por PIX ou boleto no portal do aluno. O pagamento é confirmado automaticamente, o comprovante fica pronto e o e-mail de confirmação sai na hora.',
  },
  {
    titulo: 'Chamada e frequência',
    texto: 'O professor registra a aula e as faltas; o boletim avisa quando o aluno passa de 25% de faltas.',
  },
  {
    titulo: 'Notas e boletim',
    texto: 'Avaliações por disciplina, notas em rascunho e publicação quando o professor decidir.',
  },
  {
    titulo: 'Risco de atraso',
    texto: 'O financeiro vê quem tende a atrasar e por quê, antes de a mensalidade vencer.',
  },
  {
    titulo: 'Relatórios financeiros',
    texto: 'Receitas, despesas, saldo e inadimplência por período, curso e tipo, com exportação em CSV.',
  },
  {
    titulo: 'Lembretes por e-mail',
    texto: 'Cobrança disponível, vencimento chegando e pagamento confirmado, sem ninguém precisar lembrar.',
  },
  {
    titulo: 'Registro de atividades',
    texto: 'Quem fez o quê e quando: cadastros, matrículas, notas e cobranças ficam registrados.',
  },
]

const PASSOS = [
  {
    titulo: 'A gente cadastra sua escola',
    texto: 'Você manda os dados da instituição e a lista de alunos. O cadastro fica pronto em um dia.',
  },
  {
    titulo: 'Cada pessoa recebe o acesso',
    texto: 'Secretaria, financeiro, professores e alunos recebem o primeiro acesso por e-mail.',
  },
  {
    titulo: 'A escola começa a usar',
    texto: 'Treinamos a equipe e acompanhamos o primeiro mês de perto, sem custo.',
  },
]

const GARANTIAS = [
  { titulo: 'Dados separados', texto: 'Uma escola nunca enxerga as informações de outra.' },
  { titulo: 'Acesso por perfil', texto: 'Cada pessoa vê só o que faz parte do trabalho dela.' },
  { titulo: 'Tudo registrado', texto: 'Cada operação guarda quem fez, quando e o que mudou.' },
  { titulo: 'LGPD', texto: 'Exportação dos dados a pedido e anonimização de quem saiu.' },
]

const PERGUNTAS = [
  {
    pergunta: 'Preciso instalar alguma coisa?',
    resposta:
      'Não. O Eduka funciona no navegador, no computador e no celular. Cada pessoa entra com o próprio e-mail e senha.',
  },
  {
    pergunta: 'Como as famílias pagam as mensalidades?',
    resposta:
      'Pelo portal do aluno, por PIX ou boleto. Quando o pagamento cai, a cobrança muda para paga sozinha, o comprovante fica disponível e a família recebe a confirmação por e-mail.',
  },
  {
    pergunta: 'Os professores conseguem fazer a chamada pelo celular?',
    resposta:
      'Sim. O professor vê as aulas da semana, faz a chamada, registra o conteúdo e lança as notas das avaliações, tudo pelo celular.',
  },
  {
    pergunta: 'Os dados da minha escola ficam seguros?',
    resposta:
      'Os dados de cada escola ficam separados, cada perfil acessa só o que é dele e toda alteração fica registrada. A escola pode exportar os dados de um aluno a pedido e anonimizar quem saiu, como pede a LGPD.',
  },
  {
    pergunta: 'Já tenho os alunos numa planilha. Dá para aproveitar?',
    resposta: 'Dá. Você manda a lista e a gente cadastra a escola, as turmas e os alunos para você começar.',
  },
]

/**
 * Liga o link do menu à seção que está sendo lida: a última cujo topo já
 * passou de um terço da tela. No fim da página vale a última seção (Contato),
 * que é curta demais para chegar lá.
 */
function useSecaoAtiva(ids: string[]): string {
  const [ativa, setAtiva] = useState(ids[0])
  useEffect(() => {
    let quadro = 0
    function medir() {
      quadro = 0
      const linha = window.innerHeight / 3
      const noFim = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let atual = ids[0]
      for (const id of ids) {
        const secao = document.getElementById(id)
        if (secao && secao.getBoundingClientRect().top <= linha) atual = id
      }
      setAtiva(noFim ? ids[ids.length - 1] : atual)
    }
    function agendar() {
      if (!quadro) quadro = requestAnimationFrame(medir)
    }
    medir()
    window.addEventListener('scroll', agendar, { passive: true })
    window.addEventListener('resize', agendar)
    return () => {
      window.removeEventListener('scroll', agendar)
      window.removeEventListener('resize', agendar)
      cancelAnimationFrame(quadro)
    }
  }, [ids])
  return ativa
}

/**
 * Links para seções da própria página (#perfis, #contato...): rola suave até o
 * títuloe deixa o endereço com a âncora. "#inicio" volta ao topo.
 */
function irParaSecao(evento: MouseEvent<HTMLElement>) {
  const link = (evento.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
  const id = link?.getAttribute('href')?.slice(1)
  const alvo = id ? document.getElementById(id) : null
  if (!link || !id || !alvo) return
  evento.preventDefault()
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (id === 'inicio') window.scrollTo({ top: 0, behavior: suave ? 'smooth' : 'auto' })
  else alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' })
  history.replaceState(null, '', `#${id}`)
}

const IDS_SECOES = LINKS_NAV.map((l) => l.id)

export function Home() {
  const secaoAtiva = useSecaoAtiva(IDS_SECOES)
  const [menuAberto, setMenuAberto] = useState(false)

  // Ainda não há backend para leads: abre o e-mail já preenchido.
  function pedirDemonstracao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const corpo = `Nome: ${dados.get('nome')}\nEscola: ${dados.get('escola')}\nContato: ${dados.get('contato')}`
    window.location.href = `mailto:${EMAIL_CONTATO}?subject=${encodeURIComponent(
      'Quero uma demonstração do Eduka',
    )}&body=${encodeURIComponent(corpo)}`
  }

  return (
    <div className={styles.page} onClick={irParaSecao}>
      <header className={styles.nav}>
        <div className={styles.navLinha}>
          <a href="#inicio" className={styles.marca} onClick={() => setMenuAberto(false)}>
            <img src={iconeEduka} alt="" width={28} height={28} />
            <span>eduka</span>
          </a>
          <nav
            id="menu-principal"
            className={`${styles.navLinks} ${menuAberto ? styles.aberto : ''}`}
            aria-label="Seções da página"
          >
            {LINKS_NAV.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                aria-current={secaoAtiva === link.id ? 'location' : undefined}
                onClick={() => setMenuAberto(false)}
              >
                {link.rotulo}
              </a>
            ))}
          </nav>
          <div className={styles.navAcoes}>
            <Link to={paths.login} className={`${styles.botao} ${styles.principal}`}>
              Entrar
            </Link>
            <button
              type="button"
              className={styles.menuBotao}
              aria-expanded={menuAberto}
              aria-controls="menu-principal"
              aria-label={menuAberto ? 'Fechar o menu' : 'Abrir o menu'}
              onClick={() => setMenuAberto((aberto) => !aberto)}
            >
              <Icon name={menuAberto ? 'close' : 'list'} size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.coluna}>
        <section id="inicio" className={styles.secao}>
          <p className={styles.sobretitulo}>Gestão escolar com cobrança por PIX e boleto</p>
          <h1 className={styles.titulo}>A escola inteira, num só lugar.</h1>
          <p className={styles.texto}>
            Matrículas, turmas, chamada, notas, mensalidades e despesas na mesma plataforma. Cada pessoa da
            escola entra com o próprio acesso e vê só o que é do trabalho dela.
          </p>
          <div className={styles.botoes}>
            <a href="#contato" className={styles.botao}>
              Agendar uma demonstração
            </a>
            <Link to={paths.login} className={styles.botao}>
              Entrar na plataforma
            </Link>
          </div>
          <p className={styles.nota}>Sem instalar nada · Funciona no celular · Implantação acompanhada</p>
        </section>

        <section className={styles.destaques} aria-label="Destaques do Eduka">
          {DESTAQUES.map((d) => (
            <div key={d.titulo}>
              <strong>{d.titulo}</strong>
              <span>{d.texto}</span>
            </div>
          ))}
        </section>

        <section className={styles.secao} aria-labelledby="titulo-espacos">
          <p className={styles.sobretitulo}>Para a rotina real da escola</p>
          <h2 id="titulo-espacos">Feito para quem faz a escola acontecer</h2>
          <p className={styles.texto}>Da sala de aula à secretaria, cada parte da escola tem o seu lugar no Eduka.</p>
          <dl className={styles.linhas}>
            {ESPACOS.map((espaco) => (
              <div key={espaco.legenda}>
                <dt>{espaco.legenda}</dt>
                <dd>{espaco.texto}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="perfis" className={styles.secao} aria-labelledby="titulo-perfis">
          <p className={styles.sobretitulo}>Para quem é</p>
          <h2 id="titulo-perfis">Um acesso para cada pessoa da escola</h2>
          <p className={styles.texto}>
            Ninguém precisa aprender o sistema inteiro: cada perfil abre direto no que interessa para ele.
          </p>
          <ul className={`${styles.linhas} ${styles.perfis}`} aria-label="Perfis de acesso">
            {PERFIS.map((perfil) => (
              <li key={perfil.nome}>
                <div>
                  <h3>{perfil.nome}</h3>
                  <p>{perfil.resumo}</p>
                </div>
                <div>
                  <strong>{perfil.titulo}</strong>
                  <ul>
                    {perfil.itens.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="recursos" className={styles.secao} aria-labelledby="titulo-recursos">
          <p className={styles.sobretitulo}>Recursos</p>
          <h2 id="titulo-recursos">O que a escola ganha no dia a dia</h2>
          <ul className={styles.itens}>
            {RECURSOS.map((r) => (
              <li key={r.titulo}>
                <h3>{r.titulo}</h3>
                <p>{r.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className={styles.secao} aria-labelledby="titulo-passos">
          <p className={styles.sobretitulo}>Como funciona</p>
          <h2 id="titulo-passos">Começar leva três passos</h2>
          <ol className={styles.passos}>
            {PASSOS.map((passo) => (
              <li key={passo.titulo}>
                <h3>{passo.titulo}</h3>
                <p>{passo.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.secao} aria-labelledby="titulo-seguranca">
          <p className={styles.sobretitulo}>Segurança e LGPD</p>
          <h2 id="titulo-seguranca">Os dados de cada escola ficam protegidos</h2>
          <p className={styles.texto}>
            Uma escola nunca enxerga os alunos da outra, cada pessoa acessa só o que é dela e tudo o que é feito
            no sistema fica registrado.
          </p>
          <ul className={styles.itens}>
            {GARANTIAS.map((g) => (
              <li key={g.titulo}>
                <h3>{g.titulo}</h3>
                <p>{g.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="perguntas" className={styles.secao} aria-labelledby="titulo-perguntas">
          <p className={styles.sobretitulo}>Dúvidas</p>
          <h2 id="titulo-perguntas">Perguntas frequentes</h2>
          <div className={styles.perguntas}>
            {PERGUNTAS.map((p, indice) => (
              <details key={p.pergunta} open={indice === 0}>
                <summary>
                  {p.pergunta}
                  <Icon name="chevronDown" size={18} />
                </summary>
                <p>{p.resposta}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="contato" className={`${styles.secao} ${styles.contato}`} aria-labelledby="titulo-contato">
          <div>
            <h2 id="titulo-contato">Quer ver o Eduka funcionando na sua escola?</h2>
            <p className={styles.texto}>
              Deixe seu contato: a gente marca 30 minutos, mostra o sistema por dentro com dados de exemplo e
              responde suas dúvidas.
            </p>
            <ul>
              <li>Demonstração sem compromisso</li>
              <li>Implantação acompanhada no primeiro mês</li>
            </ul>
          </div>
          <form onSubmit={pedirDemonstracao}>
            <label className={campo.field}>
              <span className={campo.label}>Seu nome</span>
              <input className={campo.control} name="nome" placeholder="Nome completo" autoComplete="name" required />
            </label>
            <label className={campo.field}>
              <span className={campo.label}>Escola</span>
              <input
                className={campo.control}
                name="escola"
                placeholder="Nome da escola"
                autoComplete="organization"
                required
              />
            </label>
            <label className={campo.field}>
              <span className={campo.label}>E-mail ou telefone</span>
              <input className={campo.control} name="contato" placeholder="Como podemos falar com você" required />
            </label>
            <Button type="submit">Quero uma demonstração</Button>
          </form>
        </section>
      </main>

      <footer className={`${styles.coluna} ${styles.rodape}`}>
        <div className={styles.rodapeTopo}>
          <div>
            <a href="#inicio" className={styles.marca}>
              <img src={iconeEduka} alt="" width={28} height={28} />
              <span>eduka</span>
            </a>
            <p>Gestão escolar e financeira para escolas que querem trabalhar com menos papel.</p>
          </div>
          <nav aria-label="Produto">
            <strong>Produto</strong>
            {LINKS_NAV.map((link) => (
              <a key={link.id} href={`#${link.id}`}>
                {link.rotulo}
              </a>
            ))}
          </nav>
          <div>
            <strong>Acesso</strong>
            <Link to={paths.login}>Entrar na plataforma</Link>
            <a href="#contato">Agendar demonstração</a>
          </div>
          <div>
            <strong>Contato</strong>
            <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>
            <span>Belo Horizonte · MG</span>
            <BotaoAjudaFlutuante tela="Página inicial" />
          </div>
        </div>
        <p className={styles.legal}>© 2026 Eduka</p>
      </footer>
    </div>
  )
}
