import type { ReactNode } from 'react'
import { PainelLayout, type ItemMenu } from '../../../components/layout/PainelLayout/PainelLayout'
import { paths } from '../../../routes/paths'
import { obterUsuarioLogado } from '../../../services/acesso/authService'

const MENU: ItemMenu[] = [
  { label: 'Escolas', icon: 'home', to: paths.superAdmin.escolas },
  { label: 'Usuários', icon: 'users', to: paths.superAdmin.usuarios },
  { label: 'Assinaturas', icon: 'card', to: paths.superAdmin.assinaturas },
]

type SuperAdminLayoutProps = {
  titulo: string
  subtitulo?: ReactNode
  /** Botões da tela, à direita do título. */
  acao?: ReactNode
  /** Link de volta, acima do título. */
  voltar?: ReactNode
  children: ReactNode
}

export function SuperAdminLayout(props: SuperAdminLayoutProps) {
  const login = obterUsuarioLogado()?.login
  return (
    <PainelLayout
      contexto="Super Console"
      menu={MENU}
      menuRotulo="Navegação do super admin"
      rotaSaida={paths.loginAdmin}
      usuario={login ? { nome: login, papel: 'Super Admin' } : undefined}
      {...props}
    />
  )
}
