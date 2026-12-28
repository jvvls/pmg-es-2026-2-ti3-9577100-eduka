import type { ReactNode } from 'react'
import { PainelLayout, type ItemMenu } from '../../../components/layout/PainelLayout/PainelLayout'
import { paths } from '../../../routes/paths'

// Menu da gestão (IU05 e IU23). Alunos, professores, acadêmico, matrículas,
// cobranças, despesas e relatórios são as telas da secretaria e do financeiro,
// abertas dentro da área do MASTER. Sem a gestão financeira contratada, o que
// é dela some do menu, com o grupo inteiro.
const MENU: ItemMenu[] = [
  { label: 'Início', icon: 'home', to: paths.master.inicio },
  { label: 'Alunos e turmas', icon: 'users', to: paths.master.alunos, grupo: 'Acadêmico' },
  { label: 'Professores', icon: 'graduationCap', to: paths.master.professores, grupo: 'Acadêmico' },
  // Também fica ativo na alocação, que é subrota do Acadêmico.
  { label: 'Acadêmico', icon: 'book', to: paths.master.academico, grupo: 'Acadêmico' },
  { label: 'Matrículas', icon: 'check', to: paths.master.matriculas, grupo: 'Acadêmico' },
  {
    label: 'Cobranças',
    icon: 'card',
    to: paths.master.cobrancas,
    modulo: 'GESTAO_FINANCEIRA',
    grupo: 'Financeiro',
  },
  {
    label: 'Despesas',
    icon: 'dollarSign',
    to: paths.master.despesas,
    modulo: 'GESTAO_FINANCEIRA',
    grupo: 'Financeiro',
  },
  {
    label: 'Relatórios',
    icon: 'barChart',
    to: paths.master.relatorios,
    modulo: 'GESTAO_FINANCEIRA',
    grupo: 'Financeiro',
  },
  {
    label: 'Recebimentos',
    icon: 'settings',
    to: paths.master.recebimentos,
    modulo: 'GESTAO_FINANCEIRA',
    grupo: 'Financeiro',
  },
  { label: 'Equipe', icon: 'users', to: paths.master.equipe, grupo: 'Escola' },
  { label: 'Atividades', icon: 'list', to: paths.master.atividades, grupo: 'Escola' },
  { label: 'Plano e faturas', icon: 'fileText', to: paths.master.planoEFaturas, grupo: 'Escola' },
]

type MasterLayoutProps = {
  titulo: string
  subtitulo?: ReactNode
  /** Botões da tela, à direita do título. */
  acao?: ReactNode
  /** Link de volta, acima do título. */
  voltar?: ReactNode
  children: ReactNode
}

export function MasterLayout(props: MasterLayoutProps) {
  return <PainelLayout contexto="Gestão da escola" menu={MENU} menuRotulo="Navegação da gestão" {...props} />
}
