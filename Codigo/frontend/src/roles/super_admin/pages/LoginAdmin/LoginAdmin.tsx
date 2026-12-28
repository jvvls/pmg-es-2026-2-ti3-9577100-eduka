import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { TelaAcesso } from '../../../../components/acesso/TelaAcesso/TelaAcesso'
import campo from '../../../../components/formulario/Campo/Campo.module.css'
import { Aviso } from '../../../../components/ui/Aviso/Aviso'
import { Button } from '../../../../components/ui/Button/Button'
import { VerificacaoCodigo } from '../../../../components/acesso/VerificacaoCodigo/VerificacaoCodigo'
import { rotaInicialPorPerfil } from '../../../../routes/paths'
import { ApiError } from '../../../../services/api'
import {
  autenticar,
  estaAutenticado,
  obterUsuarioLogado,
  type VerificacaoLogin,
} from '../../../../services/acesso/authService'
import styles from '../../../../pages/Login/Login.module.css'

export function LoginAdmin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  // Senha certa, falta o código enviado por e-mail (VerificacaoCodigo).
  const [verificacao, setVerificacao] = useState<VerificacaoLogin | null>(null)

  useEffect(() => {
    const usuario = obterUsuarioLogado()
    const destino = usuario && rotaInicialPorPerfil[usuario.perfil]
    if (estaAutenticado() && destino) {
      navigate(destino, { replace: true })
    }
  }, [navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    setAviso(null)

    if (!email.trim() || !senha) {
      setErro('Informe o e-mail administrativo e a senha.')
      return
    }

    setCarregando(true)
    try {
      const resposta = await autenticar(email, senha)
      if (resposta.verificacao) {
        setVerificacao(resposta.verificacao)
        setMostrarSenha(false)
        return
      }
      navigate(rotaInicialPorPerfil[resposta.perfil])
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setErro('Credenciais inválidas. Verifique o e-mail e a senha informados.')
        } else if (err.status === 0) {
          setErro('Não foi possível conectar ao servidor. Verifique sua conexão ou se a API está online.')
        } else {
          setErro(err.message || 'Falha ao autenticar. Tente novamente.')
        }
      } else {
        setErro('Ocorreu um erro inesperado ao tentar entrar.')
      }
    } finally {
      setCarregando(false)
    }
  }

  function voltarParaEntrar() {
    setVerificacao(null)
    setSenha('')
    setErro(null)
  }

  function handleEsqueciSenha() {
    setAviso('Para recuperar a senha, consulte o operador de infraestrutura.')
    setErro(null)
  }

  return (
    <TelaAcesso
      titulo="Administração da plataforma."
      etiqueta="Super Console"
      texto="Área restrita para cadastrar, acompanhar e suspender as escolas que usam o Eduka."
      rodape="Acesso monitorado e protegido por criptografia."
      tela="Login do Super Admin"
    >
      {verificacao ? (
        <VerificacaoCodigo
          verificacao={verificacao}
          login={email}
          onAutenticado={({ perfil }) => navigate(rotaInicialPorPerfil[perfil])}
          onVoltar={voltarParaEntrar}
        />
      ) : (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <span className={styles.formSubtitle}>Painel administrativo global</span>
          <h2 className={styles.formTitle}>Console do Administrador</h2>
          <p className={styles.formSubtitle}>Acesso restrito aos administradores da plataforma Eduka.</p>

          <div className={campo.field}>
            <label htmlFor="admin-email" className={campo.label}>
              E-mail administrativo
            </label>
            <input
              id="admin-email"
              type="email"
              className={campo.control}
              placeholder="admin@eduka.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              disabled={carregando}
              required
            />
          </div>

          <div className={campo.field}>
            <label htmlFor="master-password" className={campo.label}>
              Senha
            </label>
            <div className={styles.linhaSenha}>
              <input
                id="master-password"
                type={mostrarSenha ? 'text' : 'password'}
                className={campo.control}
                placeholder="Digite a senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="current-password"
                disabled={carregando}
                required
              />
              <Button
                className={styles.mostrar}
                onClick={() => setMostrarSenha((prev) => !prev)}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {mostrarSenha ? 'Ocultar' : 'Mostrar'}
              </Button>
            </div>
          </div>

          <Button type="submit" variant="primary" className={styles.enviar} disabled={carregando}>
            {carregando ? 'Entrando...' : 'Continuar'}
          </Button>

          {erro && <Aviso tom="erro">{erro}</Aviso>}
          {aviso && (
            <Aviso tom="info" role="status">
              {aviso}
            </Aviso>
          )}

          <button type="button" className={styles.link} onClick={handleEsqueciSenha}>
            Esqueci a senha
          </button>
        </form>
      )}
    </TelaAcesso>
  )
}
