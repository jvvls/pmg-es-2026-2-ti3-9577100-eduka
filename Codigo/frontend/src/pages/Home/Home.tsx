import { useEffect, useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import iconeEduka from '../../assets/eduka-icone.svg'
import telaAluno from '../../assets/homepage/tela-aluno.webp'
import telaDirecao from '../../assets/homepage/tela-direcao.webp'
import telaFinanceiro from '../../assets/homepage/tela-financeiro.webp'
import telaProfessor from '../../assets/homepage/tela-professor.webp'
import telaSecretaria from '../../assets/homepage/tela-secretaria.webp'
import { BotaoAjudaFlutuante } from '../../components/ajuda/BotaoAjudaFlutuante/BotaoAjudaFlutuante'
import { Icon } from '../../components/ui/Icon/Icon'
import { EMAIL_SUPORTE } from '../../config/suporte'
import { paths } from '../../routes/paths'
import { FormularioDemonstracao } from './FormularioDemonstracao'
import styles from './Home.module.css'

const EMAIL_CONTATO = EMAIL_SUPORTE

// Na ordem em que as seções aparecem na página; o rótulo é o da própria seção.
const LINKS_NAV = [
  { id: 'inicio', rotulo: 'Início' },
  { id: 'telas', rotulo: 'Telas' },
  { id: 'como-funciona', rotulo: 'Como funciona' },
  { id: 'perguntas', rotulo: 'Dúvidas' },
  { id: 'contato', rotulo: 'Contato' },
]

// Fotos do próprio sistema, com a escola fictícia do MockDataSeeder (1280 × 800).
const TELAS = [
  {
    perfil: 'Secretaria',
    texto: 'Matrículas e vagas de cada turma.',
    imagem: telaSecretaria,
    alt: 'Tela de matrículas: turmas com vagas à esquerda e os alunos da turma escolhida à direita',
  },
  {
    perfil: 'Financeiro',
    texto: 'Mensalidades por PIX e boleto.',
    imagem: telaFinanceiro,
    alt: 'Tela de cobranças: lista de mensalidades com vencimento, valor e situação',
  },
  {
    perfil: 'Professor',
    texto: 'Chamada e notas, também no celular.',
    imagem: telaProfessor,
    alt: 'Tela de chamada: alunos da turma com os botões Presente e Falta',
  },
  {
    perfil: 'Aluno e família',
    texto: 'Boletim, frequência e pagamentos.',
    imagem: telaAluno,
    alt: 'Tela do boletim: notas por bimestre, frequência e situação em cada disciplina',
  },
]

const PASSOS = [
  { titulo: 'Cadastro', texto: 'Você manda a lista de alunos e a gente cadastra a escola.' },
  { titulo: 'Acesso', texto: 'Cada pessoa recebe o primeiro acesso por e-mail.' },
  { titulo: 'Uso', texto: 'Acompanhamos o primeiro mês de perto, sem custo.' },
]

const PERGUNTAS = [
  {
    pergunta: 'Preciso instalar alguma coisa?',
    resposta: 'Não. O Eduka funciona no navegador, no computador e no celular.',
  },
  {
    pergunta: 'Como as famílias pagam as mensalidades?',
    resposta: 'Por PIX ou boleto, no portal do aluno. O pagamento é confirmado sozinho.',
  },
  {
    pergunta: 'Os dados da minha escola ficam seguros?',
    resposta:
      'Sim. Os dados de cada escola ficam separados, cada pessoa vê só o que é dela e toda alteração fica registrada, como pede a LGPD.',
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
 * Links para seções da própria página (#telas, #contato...): rola suave até o
 * título e deixa o endereço com a âncora. "#inicio" volta ao topo.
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
          <h1 className={styles.titulo}>A escola inteira, num só lugar.</h1>
          <p className={styles.texto}>Matrículas, chamada, notas e mensalidades na mesma plataforma.</p>
          <div className={styles.botoes}>
            <a href="#contato" className={styles.botao}>
              Agendar uma demonstração
            </a>
          </div>
          <img
            className={styles.foto}
            src={telaDirecao}
            alt="Tela inicial da direção: alunos matriculados, valores recebidos e a receber, e o dinheiro que entrou e saiu por mês"
            width={1920}
            height={1200}
          />
        </section>

        <section id="telas" className={styles.secao} aria-labelledby="titulo-telas">
          <h2 id="titulo-telas">Cada pessoa vê só o que é dela</h2>
          <ul className={styles.telas}>
            {TELAS.map((tela) => (
              <li key={tela.perfil}>
                <img className={styles.foto} src={tela.imagem} alt={tela.alt} width={1280} height={800} loading="lazy" />
                <h3>{tela.perfil}</h3>
                <p>{tela.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className={styles.secao} aria-labelledby="titulo-passos">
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

        <section id="perguntas" className={styles.secao} aria-labelledby="titulo-perguntas">
          <h2 id="titulo-perguntas">Perguntas frequentes</h2>
          <div className={styles.perguntas}>
            {PERGUNTAS.map((p) => (
              <details key={p.pergunta}>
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
            <h2 id="titulo-contato">Quer ver o Eduka na sua escola?</h2>
            <p className={styles.texto}>Deixe seu contato e a gente marca uma demonstração de 30 minutos.</p>
          </div>
          <FormularioDemonstracao />
        </section>
      </main>

      <footer className={`${styles.coluna} ${styles.rodape}`}>
        <div className={styles.rodapeTopo}>
          <div>
            <a href="#inicio" className={styles.marca}>
              <img src={iconeEduka} alt="" width={28} height={28} />
              <span>eduka</span>
            </a>
            <p>© 2026 Eduka · Belo Horizonte · MG</p>
          </div>
          <div>
            <strong>Contato</strong>
            <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>
            <BotaoAjudaFlutuante tela="Página inicial" />
          </div>
        </div>
      </footer>
    </div>
  )
}
