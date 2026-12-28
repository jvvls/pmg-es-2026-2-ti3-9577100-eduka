import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { gravarSessao } from '../../../../services/acesso/modulosSessao'
import { ExigeGestaoFinanceira } from './ExigeGestaoFinanceira'

describe('ExigeGestaoFinanceira', () => {
  afterEach(() => localStorage.clear())

  it('sem o módulo, o endereço direto explica; quando ele volta, a tela abre', async () => {
    gravarSessao('gestor@escola.com', [])
    const router = createMemoryRouter(
      [{ element: <ExigeGestaoFinanceira />, children: [{ path: '/master/cobrancas', element: <p>Cobranças da escola</p> }] }],
      { initialEntries: ['/master/cobrancas'] },
    )
    render(<RouterProvider router={router} />)

    expect(screen.getByText('Sua escola não contratou o módulo Gestão Financeira.')).toBeInTheDocument()
    expect(screen.queryByText('Cobranças da escola')).not.toBeInTheDocument()

    act(() => gravarSessao('gestor@escola.com', ['GESTAO_FINANCEIRA']))
    expect(screen.getByText('Cobranças da escola')).toBeInTheDocument()
  })
})
