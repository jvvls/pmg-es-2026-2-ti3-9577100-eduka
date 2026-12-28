import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../services/api'
import { ModalCadastro } from '../ModalCadastro/ModalCadastro'

/** Uma tela com o botão que abre um cadastro de um campo só. */
function Tela({ onEnviar = async () => {} }: { onEnviar?: () => Promise<void> }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button onClick={() => setAberto(true)}>Novo</button>
      {aberto && <Cadastro onEnviar={onEnviar} onFechar={() => setAberto(false)} />}
    </>
  )
}

function Cadastro({ onEnviar, onFechar }: { onEnviar: () => Promise<void>; onFechar: () => void }) {
  const [nome, setNome] = useState('')
  return (
    <ModalCadastro
      titulo="Novo item"
      rotuloSalvar="Salvar"
      valores={nome}
      validar={() => true}
      onEnviar={onEnviar}
      onFechar={onFechar}
    >
      <input aria-label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
    </ModalCadastro>
  )
}

const cadastro = () => screen.queryByRole('dialog', { name: 'Novo item' })
const pergunta = () => screen.queryByRole('dialog', { name: 'Sair sem salvar?' })

async function abrir(onEnviar?: () => Promise<void>) {
  render(<Tela onEnviar={onEnviar} />)
  await userEvent.click(screen.getByRole('button', { name: 'Novo' }))
}

const FECHAR = {
  Cancelar: () => userEvent.click(screen.getByRole('button', { name: 'Cancelar' })),
  X: () => userEvent.click(screen.getByRole('button', { name: 'Fechar' })),
  Esc: async () => {
    fireEvent.keyDown(cadastro() as HTMLElement, { key: 'Escape' })
  },
  'o voltar do celular': async () => {
    fireEvent(cadastro() as HTMLElement, new Event('cancel', { cancelable: true }))
  },
}

describe('Modal', () => {
  it.each(Object.entries(FECHAR))('sem mudança, %s fecha direto e o foco volta ao botão que abriu', async (_, fechar) => {
    await abrir()

    await fechar()

    expect(cadastro()).not.toBeInTheDocument()
    expect(pergunta()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Novo' })).toHaveFocus()
  })

  it.each(Object.entries(FECHAR))('com algo preenchido, %s pergunta antes', async (_, fechar) => {
    await abrir()
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana')

    await fechar()
    await userEvent.click(within(pergunta() as HTMLElement).getByRole('button', { name: 'Continuar editando' }))
    expect(pergunta()).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveValue('Ana')

    await fechar()
    await userEvent.click(screen.getByRole('button', { name: 'Sair sem salvar' }))
    expect(cadastro()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Novo' })).toHaveFocus()
  })

  it('voltar o campo ao que era não conta como mudança', async () => {
    await abrir()
    await userEvent.type(screen.getByLabelText('Nome'), 'A')
    await userEvent.clear(screen.getByLabelText('Nome'))

    await FECHAR.Cancelar()

    expect(cadastro()).not.toBeInTheDocument()
  })

  it('se o navegador fecha sozinho (sem o evento cancel), reabre e pergunta', async () => {
    await abrir()
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana')

    const dialogo = cadastro() as HTMLDialogElement
    dialogo.open = false
    fireEvent(dialogo, new Event('close'))

    expect(dialogo.open).toBe(true)
    expect(pergunta()).toBeInTheDocument()
  })

  it('o erro ao salvar rola até ficar visível', async () => {
    // Como nos navegadores novos, em que devolve uma Promise: não pode virar a limpeza do efeito.
    const rolar = vi.spyOn(Element.prototype, 'scrollIntoView').mockReturnValue(Promise.resolve() as unknown as void)
    await abrir(async () => {
      throw new ApiError(500, 'Banco fora do ar')
    })

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Banco fora do ar')
    expect(rolar.mock.contexts).toContain(alerta)

    await FECHAR.Cancelar()
    expect(cadastro()).not.toBeInTheDocument()
    rolar.mockRestore()
  })
})
