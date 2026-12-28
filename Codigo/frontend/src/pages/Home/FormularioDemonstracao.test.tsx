import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FormularioDemonstracao } from './FormularioDemonstracao'

async function preencher(contato: string) {
  render(<FormularioDemonstracao />)
  await userEvent.type(screen.getByLabelText(/Seu nome/), 'Ana Souza')
  await userEvent.type(screen.getByLabelText(/Escola/), 'Colégio Ipê')
  if (contato) await userEvent.type(screen.getByLabelText(/E-mail ou telefone/), contato)
  await userEvent.click(screen.getByRole('button', { name: 'Quero uma demonstração' }))
}

describe('Quero uma demonstração', () => {
  it.each(['abc', 'ana@', '9999', ''])('contato "%s" é recusado com o motivo no campo', async (contato) => {
    await preencher(contato)

    expect(screen.getByLabelText(/E-mail ou telefone/)).toHaveFocus()
    expect(screen.getByLabelText(/E-mail ou telefone/)).toHaveAccessibleDescription(/^Informe um e-mail/)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it.each(['ana@escola.com.br', '(31) 99999-0000', '+55 31 3333-4444'])(
    'com o contato "%s", avisa que abriu o e-mail e mostra para onde escrever',
    async (contato) => {
      await preencher(contato)

      expect(screen.getByRole('status')).toHaveTextContent('Se nada abriu, escreva para contato@eduka.com.br')
    },
  )

  it('o e-mail de contato já aparece antes do envio', () => {
    render(<FormularioDemonstracao />)
    expect(screen.getByRole('link', { name: 'contato@eduka.com.br' })).toHaveAttribute(
      'href',
      'mailto:contato@eduka.com.br',
    )
  })
})
