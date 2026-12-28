import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'

/**
 * Monta a tela num roteador de verdade (createMemoryRouter), como no app. O
 * <MemoryRouter> não serve para o que pergunta antes de sair (useBlocker): os
 * formulários em diálogo e as telas com useConfirmarSaida.
 */
export function renderNaRota(tela: ReactNode, url = '/') {
  const router = createMemoryRouter([{ path: '*', element: tela }], { initialEntries: [url] })
  return { router, ...render(<RouterProvider router={router} />) }
}
