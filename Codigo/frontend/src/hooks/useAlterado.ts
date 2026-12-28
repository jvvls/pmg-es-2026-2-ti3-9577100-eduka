import { useState } from 'react'

/**
 * Diz se os valores de um formulário mudaram desde que ele abriu; voltar um
 * campo ao valor de antes não conta. Quando os dados ainda vão ser carregados,
 * `pronto` diz a partir de quando comparar.
 */
export function useAlterado(valores: unknown, pronto = true): boolean {
  const atual = pronto ? JSON.stringify(valores) : null
  const [inicial, setInicial] = useState(atual)
  // Acabou de carregar (ou voltou a carregar): recomeça a comparação daqui.
  if ((atual === null) !== (inicial === null)) setInicial(atual)
  return atual !== null && inicial !== null && atual !== inicial
}
