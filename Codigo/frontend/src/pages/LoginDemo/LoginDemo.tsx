import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { TelaAcesso } from '../../components/acesso/TelaAcesso/TelaAcesso'
import { Aviso } from '../../components/ui/Aviso/Aviso'
import { Button } from '../../components/ui/Button/Button'
import { Campo } from '../../components/formulario/Campo/Campo'
import { Icon } from '../../components/ui/Icon/Icon'
import { rotaInicialPorPerfil } from '../../routes/paths'
import { ApiError, ehEscolaSuspensa, motivoDaSuspensao, rotaAcessoSuspenso } from '../../services/api'
import { entrarComoDemo, listarContasDemo, type ContaDemo, type GrupoDemo } from '../../services/acesso/demoService'
import styles from '../LoginDev/LoginDev.module.css'
import demoStyles from './LoginDemo.module.css'

// Versão de apresentação do /login/dev: entra no build com VITE_DEMO=true (ver
// router.tsx). Primeiro pede o login e a senha do acesso de demonstração; o
// backend confere e devolve as contas de teste. Nenhuma senha de conta passa
// pelo front: o token da conta escolhida sai de POST /demo/entrar.
export function LoginDemo() {
  const navigate = useNavigate()
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [grupos, setGrupos] = useState<GrupoDemo[] | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [entrando, setEntrando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function liberar(evento: FormEvent) {
    evento.preventDefault()
    setCarregando(true)
    setErro(null)
    try {
      setGrupos(await listarContasDemo(login, senha))
    } catch (e) {
      setErro(mensagemDeErro(e, 'Login ou senha do acesso de demonstração inválidos.'))
    } finally {
      setCarregando(false)
    }
  }

  async function entrarComo(conta: ContaDemo) {
    setEntrando(conta.login)
    setErro(null)
    try {
      const { perfil } = await entrarComoDemo(login, senha, conta.login)
      navigate(rotaInicialPorPerfil[perfil], { replace: true })
    } catch (e) {
      // Escola suspensa: o mesmo aviso (IU04) do login normal.
      if (ehEscolaSuspensa(e)) {
        navigate(rotaAcessoSuspenso(motivoDaSuspensao(e)), { replace: true })
        return
      }
      setErro(mensagemDeErro(e, `Não foi possível entrar como ${conta.rotulo}.`))
      setEntrando(null)
    }
  }

  return (
    <TelaAcesso
      titulo={grupos === null ? 'Acesso de teste' : 'Entrar como…'}
      etiqueta="Ambiente de demonstração"
      texto={
        grupos === null
          ? 'Entre com o acesso de demonstração para ver as contas de cada perfil.'
          : 'Um clique entra com a conta de teste do perfil e abre a área dele.'
      }
      tela="Acesso de demonstração"
    >
      {grupos === null ? (
        <form className={demoStyles.form} onSubmit={liberar} noValidate>
          <Campo label="E-mail" obrigatorio>
            {(props) => (
              <input
                {...props}
                type="email"
                autoComplete="username"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
              />
            )}
          </Campo>
          <Campo label="Senha" obrigatorio>
            {(props) => (
              <input
                {...props}
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            )}
          </Campo>
          <Button type="submit" variant="primary" icon="lock" disabled={carregando || !login.trim() || !senha}>
            {carregando ? 'Conferindo…' : 'Ver contas de teste'}
          </Button>
        </form>
      ) : (
        <>
          {grupos.length === 0 && <p>Nenhuma conta de teste no banco. Confira se o backend subiu com o perfil demo.</p>}
          {grupos.map((grupo) => (
            <section key={grupo.titulo} className={styles.grupo} aria-label={grupo.titulo}>
              <h2 className={styles.tituloGrupo}>{grupo.titulo}</h2>
              <p className={styles.descricaoGrupo}>{grupo.descricao}</p>
              <ul className={styles.contas}>
                {grupo.contas.map((conta) => (
                  <li key={conta.login}>
                    <button
                      type="button"
                      className={styles.conta}
                      disabled={entrando !== null}
                      onClick={() => entrarComo(conta)}
                    >
                      <span className={styles.textoConta}>
                        <strong>{entrando === conta.login ? 'Entrando…' : conta.rotulo}</strong>
                        <span className={styles.login}>{conta.login}</span>
                      </span>
                      <Icon name="arrowRight" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {erro && (
        <Aviso tom="erro" className={styles.erro}>
          {erro}
        </Aviso>
      )}
    </TelaAcesso>
  )
}

function mensagemDeErro(e: unknown, seNaoAutorizado: string): string {
  if (e instanceof ApiError && e.status === 401) return seNaoAutorizado
  if (e instanceof ApiError && e.status === 404) {
    return 'O acesso de demonstração está desligado neste ambiente (backend sem o perfil demo).'
  }
  return e instanceof ApiError ? e.message : 'Erro inesperado. Tente de novo.'
}
