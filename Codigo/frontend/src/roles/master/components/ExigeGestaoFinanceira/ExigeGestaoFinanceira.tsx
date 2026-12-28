import { Outlet } from 'react-router'
import { Moldura } from '../../../../components/ui/Tabela/Tabela'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { useModulos } from '../../../../services/acesso/modulosSessao'
import { MasterLayout } from '../../layouts/MasterLayout'

/**
 * Guarda as telas de dinheiro da gestão. Sem o módulo elas já não aparecem no
 * menu; pelo endereço direto, a tela diz que ele não está contratado. Se o
 * módulo volta com a tela aberta, ela abre sozinha.
 */
export function ExigeGestaoFinanceira() {
  const temModulo = useModulos()
  if (temModulo('GESTAO_FINANCEIRA')) return <Outlet />
  return (
    <MasterLayout titulo="Gestão Financeira">
      <Moldura>
        <Estado tipo="vazio" titulo="Sua escola não contratou o módulo Gestão Financeira.">
          Cobranças, despesas, relatórios e recebimentos fazem parte dele. Para contratar, fale com o suporte do Eduka em
          Ajuda.
        </Estado>
      </Moldura>
    </MasterLayout>
  )
}
