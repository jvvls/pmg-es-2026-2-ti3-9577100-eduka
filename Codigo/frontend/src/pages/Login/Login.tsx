import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { TelaAcesso } from '../../components/acesso/TelaAcesso/TelaAcesso'
import campo from '../../components/formulario/Campo/Campo.module.css'
import { Aviso } from '../../components/ui/Aviso/Aviso'
import { Button } from '../../components/ui/Button/Button'
import { VerificacaoCodigo } from '../../components/acesso/VerificacaoCodigo/VerificacaoCodigo'
import { rotaInicialPorPerfil } from '../../routes/paths'
import {
  ApiError,
  ehEscolaSuspensa,
  ehModuloNaoContratado,
  motivoDaSuspensao,
  rotaAcessoSuspenso,
} from '../../services/api'
import {
  autenticar,
  definirSenhaDefinitiva,
  estaAutenticado,
  obterUsuarioLogado,
  type LoginResponse,
  type VerificacaoLogin,
} from '../../services/acesso/authService'
import { MODULOS_ESCOLA, ROTULOS_MODULO, type ModuloEscola } from '../../types/escola/escola'
import styles from './Login.module.css'
import { RecuperarSenha } from './RecuperarSenha'

// Mesmo mínimo do backend (UsuarioService.validarSenha).
const SENHA_TAMANHO_MINIMO = 8

/** Quem só existe com um módulo (FINANCEIRO, professor, aluno) não entra sem ele. */
function mensagemModuloNaoContratado(modulo: ModuloEscola): string {
  return `Seu acesso depende do módulo ${ROTULOS_MODULO[modulo]}, que a sua escola não contratou. Fale com a administração da escola.`
}

// Login da escola: master, secretaria, financeiro, professor e aluno entram
// por aqui e caem na área do próprio perfil. O console da plataforma tem a
// tela dele, em /login/admin.
//
// Quem entra com a senha provisória (recebida por e-mail no cadastro) passa
// antes pela etapa "novaSenha": o backend só emite o token depois da troca.
//
// Com a senha certa, a última etapa é "codigo": o backend manda um código por
// e-mail e só emite o token quando ele é confirmado (VerificacaoCodigo).
//
// "Esqueceu sua senha?" abre a etapa "recuperar" (RecuperarSenha): um código
// vai para o e-mail do cadastro e, com ele, o usuário define uma senha nova.
export function Login() {
  const navigate = useNavigate()
  const [etapa, setEtapa] = useState<'entrar' | 'novaSenha' | 'codigo' | 'recuperar'>('entrar')
  const [verificacao, setVerificacao] = useState<VerificacaoLogin | null>(null)
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)
  // A sessão caiu porque a escola deixou de ter o módulo do perfil (PainelLayout).
  const [busca] = useSearchParams()
  const moduloPerdido = MODULOS_ESCOLA.find((m) => m === busca.get('modulo'))
  const [erro, setErro] = useState<string | null>(
    moduloPerdido ? mensagemModuloNaoContratado(moduloPerdido) : null,
  )
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    const usuario = obterUsuarioLogado()
    const destino = usuario && rotaInicialPorPerfil[usuario.perfil]
    if (estaAutenticado() && destino) {
      navigate(destino, { replace: true })
    }
  }, [navigate])

  function mensagemDeErro(err: unknown): string {
    if (!(err instanceof ApiError)) return 'Ocorreu um erro inesperado ao tentar entrar.'
    if (ehModuloNaoContratado(err)) return mensagemModuloNaoContratado(err.modulo)
    if (err.status === 0) {
      return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
    }
    if (err.status === 401) {
      // O backend usa 401 também para a senha provisória vencida, e só o
      // detalhe diferencia os dois casos.
      return err.detalhe?.toLowerCase().includes('expirada')
        ? 'Sua senha provisória expirou. Use "Esqueceu sua senha?" ou peça um novo acesso à secretaria.'
        : 'E-mail, matrícula ou senha incorretos. Confira os dados e tente novamente.'
    }
    if (err.status === 400 && err.detalhe) return err.detalhe
    return 'Não foi possível entrar agora. Tente novamente em instantes.'
  }

  // Depois da senha (ou da troca da provisória): ou a sessão já abriu, ou
  // falta o código enviado por e-mail.
  function concluir(resposta: LoginResponse) {
    if (resposta.verificacao) {
      setVerificacao(resposta.verificacao)
      setMostrarSenha(false)
      setErro(null)
      setEtapa('codigo')
      return
    }
    navigate(rotaInicialPorPerfil[resposta.perfil], { replace: true })
  }

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    setAviso(null)

    if (!login.trim() || !senha) {
      setErro('Informe seu e-mail ou matrícula e a senha de acesso.')
      return
    }

    setCarregando(true)
    try {
      const resposta = await autenticar(login, senha)
      if (resposta.trocaSenhaObrigatoria) {
        setMostrarSenha(false)
        setEtapa('novaSenha')
        return
      }
      concluir(resposta)
    } catch (err) {
      if (ehEscolaSuspensa(err)) {
        navigate(rotaAcessoSuspenso(motivoDaSuspensao(err)), { replace: true })
        return
      }
      setErro(mensagemDeErro(err))
    } finally {
      setCarregando(false)
    }
  }

  async function salvarNovaSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)

    if (novaSenha.length < SENHA_TAMANHO_MINIMO) {
      setErro(`A nova senha precisa ter ao menos ${SENHA_TAMANHO_MINIMO} caracteres.`)
      return
    }
    if (novaSenha !== confirmacao) {
      setErro('As senhas não conferem. Digite a mesma senha nos dois campos.')
      return
    }
    if (novaSenha === senha) {
      setErro('A nova senha precisa ser diferente da senha provisória.')
      return
    }

    setCarregando(true)
    try {
      concluir(await definirSenhaDefinitiva(login, senha, novaSenha))
    } catch (err) {
      if (ehEscolaSuspensa(err)) {
        navigate(rotaAcessoSuspenso(motivoDaSuspensao(err)), { replace: true })
        return
      }
      setErro(mensagemDeErro(err))
    } finally {
      setCarregando(false)
    }
  }

  function voltarParaEntrar() {
    setEtapa('entrar')
    setAviso(null)
    setVerificacao(null)
    setSenha('')
    setNovaSenha('')
    setConfirmacao('')
    setMostrarSenha(false)
    setErro(null)
  }

  function handleEsqueciSenha() {
    setErro(null)
    setAviso(null)
    setMostrarSenha(false)
    setEtapa('recuperar')
  }

  function senhaRedefinida(loginRecuperado: string) {
    voltarParaEntrar()
    setLogin(loginRecuperado)
    setAviso('Senha redefinida. Entre com a nova senha.')
  }

  const tipoSenha = mostrarSenha ? 'text' : 'password'
  const botaoMostrar = (
    <Button
      className={styles.mostrar}
      icon={mostrarSenha ? 'eyeOff' : 'eye'}
      onClick={() => setMostrarSenha((atual) => !atual)}
      aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
    >
      {mostrarSenha ? 'Ocultar' : 'Mostrar'}
    </Button>
  )

  return (
    <TelaAcesso
      titulo="Portal de Acesso Acadêmico"
      texto="Matrículas, aulas e pagamentos da sua escola, de um jeito simples."
      rodape="EDUKA Platform · Acesso seguro"
      tela="Login"
    >
      {etapa === 'codigo' && verificacao ? (
        <VerificacaoCodigo
          verificacao={verificacao}
          login={login}
          onAutenticado={concluir}
          onVoltar={voltarParaEntrar}
        />
      ) : etapa === 'recuperar' ? (
        <RecuperarSenha
          loginInicial={login}
          onConcluido={senhaRedefinida}
          onVoltar={voltarParaEntrar}
        />
      ) : etapa === 'entrar' ? (
        <form className={styles.form} onSubmit={entrar} noValidate>
          <h2 className={styles.formTitle}>Entrar</h2>

          <div className={campo.field}>
            <label htmlFor="login-usuario" className={campo.label}>
              E-mail ou matrícula
            </label>
            <input
              id="login-usuario"
              type="text"
              inputMode="email"
              className={campo.control}
              placeholder="usuario@escola.com.br ou matrícula"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={carregando}
              autoFocus
            />
          </div>

          <div className={campo.field}>
            <label htmlFor="login-senha" className={campo.label}>
              Senha de acesso
            </label>
            <div className={styles.linhaSenha}>
              <input
                id="login-senha"
                type={tipoSenha}
                className={campo.control}
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="current-password"
                disabled={carregando}
              />
              {botaoMostrar}
            </div>
          </div>

          <Button type="submit" variant="primary" className={styles.enviar} disabled={carregando}>
            {carregando ? 'Entrando…' : 'Acessar instituição'}
          </Button>

          <button type="button" className={styles.link} onClick={handleEsqueciSenha}>
            Esqueceu sua senha?
          </button>

          {erro && <Aviso tom="erro">{erro}</Aviso>}

          {aviso && <Aviso tom="sucesso">{aviso}</Aviso>}
        </form>
      ) : (
        <form className={styles.form} onSubmit={salvarNovaSenha} noValidate>
          <h2 className={styles.formTitle}>Crie sua senha</h2>
          <p className={styles.formSubtitle}>
            Este é o seu primeiro acesso. Troque a senha provisória por uma só sua para
            continuar.
          </p>

          <div className={campo.field}>
            <label htmlFor="login-nova-senha" className={campo.label}>
              Nova senha
            </label>
            <div className={styles.linhaSenha}>
              <input
                id="login-nova-senha"
                type={tipoSenha}
                className={campo.control}
                placeholder={`Ao menos ${SENHA_TAMANHO_MINIMO} caracteres`}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                autoComplete="new-password"
                disabled={carregando}
                autoFocus
              />
              {botaoMostrar}
            </div>
          </div>

          <div className={campo.field}>
            <label htmlFor="login-confirmacao" className={campo.label}>
              Confirme a nova senha
            </label>
            <input
              id="login-confirmacao"
              type={tipoSenha}
              className={campo.control}
              placeholder="Repita a nova senha"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              autoComplete="new-password"
              disabled={carregando}
            />
          </div>

          <Button type="submit" variant="primary" className={styles.enviar} disabled={carregando}>
            {carregando ? 'Salvando…' : 'Salvar e entrar'}
          </Button>

          <button
            type="button"
            className={styles.link}
            onClick={voltarParaEntrar}
            disabled={carregando}
          >
            Voltar para o login
          </button>

          {erro && <Aviso tom="erro">{erro}</Aviso>}
        </form>
      )}
    </TelaAcesso>
  )
}
