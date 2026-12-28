import { useNavigate } from 'react-router'
import { TelaAcesso } from '../../components/acesso/TelaAcesso/TelaAcesso'
import { Button } from '../../components/ui/Button/Button'
import { paths } from '../../routes/paths'
import { limparSessao, obterUsuarioLogado } from '../../services/acesso/authService'

type AreaEmConstrucaoProps = {
  area: string
}

// Tela provisória da rota-mãe de um perfil cujas telas ainda não existem.
// Substitua pelo layout/painel real do perfil quando ele for desenvolvido.
export function AreaEmConstrucao({ area }: AreaEmConstrucaoProps) {
  const navigate = useNavigate()
  const sessao = obterUsuarioLogado()

  function sair() {
    limparSessao()
    navigate(paths.login, { replace: true })
  }

  return (
    <TelaAcesso
      titulo="Área em construção"
      etiqueta={area}
      texto={`${sessao ? `Você entrou como ${sessao.login}. ` : ''}As telas deste perfil ainda estão sendo desenvolvidas.`}
      tela="Área em construção"
    >
      <Button icon="logout" onClick={sair}>
        Sair
      </Button>
    </TelaAcesso>
  )
}
