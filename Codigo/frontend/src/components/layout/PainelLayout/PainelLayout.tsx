import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'
import logoEduka from '../../../assets/eduka-logo.svg'
import { paths } from '../../../routes/paths'
import { EVENTO_ESCOLA_SUSPENSA, EVENTO_MODULO_NAO_CONTRATADO, rotaAcessoSuspenso } from '../../../services/api'
import { limparSessao, obterUsuarioLogado } from '../../../services/acesso/authService'
import { MODULO_DO_PERFIL, useModulos } from '../../../services/acesso/modulosSessao'
import type { ModuloEscola } from '../../../types/escola/escola'
import { AjudaContexto } from '../../ajuda/AjudaContexto'
import { CentralAjuda } from '../../ajuda/CentralAjuda/CentralAjuda'
import { AvisoSuspensao } from '../AvisoSuspensao/AvisoSuspensao'
import { Button } from '../../ui/Button/Button'
import { Icon, type IconName } from '../../ui/Icon/Icon'
import { Modal } from '../../modal/Modal/Modal'
import { Dica } from '../../ui/Dica/Dica'
import styles from './PainelLayout.module.css'

/** Item da barra lateral; sem `to` ainda não tem página e aparece desabilitado. */
export type ItemMenu = {
  label: string
  icon: IconName
  /**
   * Página do item. Sem ela, o item aparece apagado com a dica "Em breve",
   * marcando o que ainda falta implementar (no celular, some por inteiro).
   */
  to?: string
  /** Módulo que a escola precisa ter contratado; sem ele, o item some. */
  modulo?: ModuloEscola
  /** Título acima do item (ex.: "Financeiro"); itens seguidos com o mesmo grupo ficam juntos. */
  grupo?: string
}

type PainelLayoutProps = {
  /** Área, embaixo da logo na barra lateral (ex.: "Secretaria"). */
  contexto: string
  titulo: string
  subtitulo?: ReactNode
  /** Botões da tela (ex.: "Nova despesa"), à direita do título. */
  acao?: ReactNode
  /** Link de volta (LinkVoltar), acima do título. */
  voltar?: ReactNode
  /** Sem itens, a barra lateral fica só com a marca, "Ajuda" e "Sair". */
  menu?: ItemMenu[]
  /** Rótulo acessível do menu (ex.: "Navegação da secretaria"). */
  menuRotulo?: string
  /**
   * Orientações da área, no topo da Central de ajuda. A Central abre em toda
   * tela, com ou sem elas: contato da escola, suporte do Eduka e perguntas do perfil.
   */
  ajuda?: ReactNode
  /** Para onde o "Sair" leva; o padrão é o login da escola. */
  rotaSaida?: string
  /** Quem está logado, antes de "Ajuda" (ex.: o login e o perfil). */
  usuario?: { nome: string; papel: string }
  children: ReactNode
}

/** Junta os itens seguidos do mesmo grupo, na ordem em que vieram. */
function agrupar(itens: ItemMenu[]): { grupo?: string; itens: ItemMenu[] }[] {
  const blocos: { grupo?: string; itens: ItemMenu[] }[] = []
  for (const item of itens) {
    const ultimo = blocos.at(-1)
    if (ultimo && ultimo.grupo === item.grupo) ultimo.itens.push(item)
    else blocos.push({ grupo: item.grupo, itens: [item] })
  }
  return blocos
}

/**
 * Casca das telas logadas de todos os perfis: barra lateral com a marca, o
 * menu, "Ajuda" e "Sair", e o conteúdo com título e ações. Abaixo de 1080px a
 * barra vira uma gaveta, aberta pelo botão "Menu".
 */
export function PainelLayout({
  contexto,
  titulo,
  subtitulo,
  acao,
  voltar,
  menu = [],
  menuRotulo,
  ajuda,
  rotaSaida = paths.login,
  usuario,
  children,
}: PainelLayoutProps) {
  const navigate = useNavigate()
  const [ajudaAberta, setAjudaAberta] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const botaoMenu = useRef<HTMLButtonElement>(null)
  const botaoFechar = useRef<HTMLButtonElement>(null)
  const idLateral = useId()
  const temModulo = useModulos()
  const itens = menu.filter((item) => !item.modulo || temModulo(item.modulo))
  const perfil = obterUsuarioLogado()?.perfil ?? null
  const ehMaster = perfil === 'MASTER'

  // A escola foi suspensa com a tela aberta: qualquer requisição volta
  // ESCOLA_SUSPENSA. Encerra a sessão e mostra o aviso (IU04).
  useEffect(() => {
    function aoSuspender(evento: Event) {
      limparSessao()
      navigate(rotaAcessoSuspenso((evento as CustomEvent<string | null>).detail), { replace: true })
    }
    window.addEventListener(EVENTO_ESCOLA_SUSPENSA, aoSuspender)
    return () => window.removeEventListener(EVENTO_ESCOLA_SUSPENSA, aoSuspender)
  }, [navigate])

  // O SUPER_ADMIN tirou o módulo do perfil (ex.: a gestão financeira, com o
  // FINANCEIRO logado): nada mais funciona. Encerra a sessão e explica no
  // login. Outro módulo só some do menu (useModulos).
  useEffect(() => {
    function aoPerderModulo(evento: Event) {
      const perfil = obterUsuarioLogado()?.perfil
      const modulo = (evento as CustomEvent<ModuloEscola>).detail
      if (!perfil || MODULO_DO_PERFIL[perfil] !== modulo) return
      limparSessao()
      navigate(`${paths.login}?${new URLSearchParams({ modulo })}`, { replace: true })
    }
    window.addEventListener(EVENTO_MODULO_NAO_CONTRATADO, aoPerderModulo)
    return () => window.removeEventListener(EVENTO_MODULO_NAO_CONTRATADO, aoPerderModulo)
  }, [navigate])

  // Gaveta aberta: a página atrás não rola nem recebe foco (inert), Esc fecha
  // e o foco volta ao botão "Menu". Numa janela larga não há gaveta.
  useEffect(() => {
    if (!menuAberto) return
    const origem = botaoMenu.current
    const overflowAnterior = document.body.style.overflow
    const telaLarga = window.matchMedia?.('(min-width: 1080px)')
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setMenuAberto(false)
    }
    function aoAlargar(evento: MediaQueryListEvent) {
      if (evento.matches) setMenuAberto(false)
    }
    document.body.style.overflow = 'hidden'
    botaoFechar.current?.focus()
    document.addEventListener('keydown', aoTeclar)
    telaLarga?.addEventListener('change', aoAlargar)
    return () => {
      document.body.style.overflow = overflowAnterior
      document.removeEventListener('keydown', aoTeclar)
      telaLarga?.removeEventListener('change', aoAlargar)
      origem?.focus()
    }
  }, [menuAberto])

  function fecharMenu() {
    setMenuAberto(false)
  }

  function abrirAjuda() {
    fecharMenu()
    setAjudaAberta(true)
  }

  // JWT e stateless: basta descartar o token local. replace impede que o
  // "voltar" reabra o painel.
  function sair() {
    limparSessao()
    navigate(rotaSaida, { replace: true })
  }

  function renderizarItem(item: ItemMenu) {
    if (item.to) {
      return (
        <NavLink
          key={item.label}
          to={item.to}
          className={({ isActive }) => `${styles.item} ${isActive ? styles.ativo : ''}`}
          onClick={fecharMenu}
        >
          <Icon name={item.icon} size={16} />
          <span>{item.label}</span>
        </NavLink>
      )
    }
    return (
      <Dica key={item.label} texto="Em breve" className={`${styles.alvoItem} ${styles.semPagina}`}>
        <button type="button" className={styles.item} disabled>
          <Icon name={item.icon} size={16} />
          <span>{item.label}</span>
        </button>
      </Dica>
    )
  }

  return (
    <div className={styles.shell}>
      <a className={styles.pular} href="#conteudo" inert={menuAberto}>
        Pular para o conteúdo
      </a>

      {/* Só em tela estreita: abre a barra lateral como gaveta. */}
      <div className={styles.barraMovel} inert={menuAberto}>
        <button
          ref={botaoMenu}
          type="button"
          className={styles.botaoMenu}
          aria-expanded={menuAberto}
          aria-controls={idLateral}
          onClick={() => setMenuAberto(true)}
        >
          <Icon name="list" size={18} />
          Menu
        </button>
        <img src={logoEduka} alt="" height={24} />
      </div>

      {menuAberto && <div className={styles.fundo} onClick={fecharMenu} />}

      <aside id={idLateral} className={`${styles.lateral} ${menuAberto ? styles.aberta : ''}`}>
        <div className={styles.marca}>
          <img src={logoEduka} alt="eduka" height={28} />
          <span className={styles.contexto}>{contexto}</span>
          {menuAberto && (
            <button
              ref={botaoFechar}
              type="button"
              className={styles.fecharMenu}
              aria-label="Fechar o menu"
              onClick={fecharMenu}
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>

        {itens.length > 0 && (
          <nav className={styles.nav} aria-label={menuRotulo}>
            {agrupar(itens).map(({ grupo, itens }, indice) =>
              grupo ? (
                <div key={grupo} className={styles.grupo} role="group" aria-labelledby={`${idLateral}-grupo-${indice}`}>
                  <span id={`${idLateral}-grupo-${indice}`} className={styles.grupoRotulo}>
                    {grupo}
                  </span>
                  {itens.map(renderizarItem)}
                </div>
              ) : (
                itens.map(renderizarItem)
              ),
            )}
          </nav>
        )}

        {/* Quem está logado, "Ajuda" e "Sair": sempre no pé da barra. */}
        <div className={styles.conta}>
          {usuario && (
            <div className={styles.usuario} title={usuario.nome}>
              <strong>{usuario.nome}</strong>
              <span>{usuario.papel}</span>
            </div>
          )}
          <Dica texto="Contato da escola, suporte e dúvidas frequentes" className={styles.alvoItem}>
            <button type="button" className={styles.item} onClick={abrirAjuda} aria-haspopup="dialog">
              <Icon name="help" size={16} />
              Ajuda
            </button>
          </Dica>
          <button type="button" className={styles.item} onClick={sair}>
            <Icon name="logout" size={16} />
            Sair
          </button>
        </div>
      </aside>

      <main id="conteudo" tabIndex={-1} className={styles.conteudo} inert={menuAberto}>
        {ehMaster && <AvisoSuspensao />}
        <header className={styles.topo}>
          <div className={styles.texto}>
            {voltar && <div className={styles.voltar}>{voltar}</div>}
            <h1 className={styles.titulo}>{titulo}</h1>
            {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
          </div>
          {acao && <div className={styles.acoes}>{acao}</div>}
        </header>
        <div className={styles.pagina}>
          {/* Os indicadores de ajuda das telas (IndicadorAjuda) abrem a Central por aqui. */}
          <AjudaContexto.Provider value={abrirAjuda}>{children}</AjudaContexto.Provider>
        </div>
      </main>

      {ajudaAberta && (
        <Modal
          titulo="Central de ajuda"
          subtitulo={
            perfil === 'MASTER' || perfil === 'SUPER_ADMIN'
              ? 'Orientações, dúvidas frequentes e o suporte do Eduka.'
              : 'Fale com a sua escola ou com o suporte do Eduka.'
          }
          onFechar={() => setAjudaAberta(false)}
          rodape={<Button onClick={() => setAjudaAberta(false)}>Fechar</Button>}
        >
          <CentralAjuda perfil={perfil} tela={titulo} dicas={ajuda} />
        </Modal>
      )}
    </div>
  )
}
