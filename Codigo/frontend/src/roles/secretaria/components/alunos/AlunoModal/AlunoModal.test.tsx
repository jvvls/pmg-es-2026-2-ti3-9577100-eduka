import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../../../services/api'
import { AlunoModal } from './AlunoModal'
import { renderNaRota } from '../../../../../test/rota'

describe('AlunoModal: dado repetido', () => {
  it.each([
    ['Ja existe aluno com este CPF nesta escola', /^CPF/, 'Já existe um aluno cadastrado com este CPF.'],
    ['Numero de matricula ja cadastrado', /^Matrícula/, 'Já existe um aluno com este número de matrícula.'],
    ['Login ja cadastrado', /^E-mail/, 'Este e-mail já é usado por outro usuário.'],
  ])('"%s" marca o campo certo', async (detalhe, rotulo, mensagem) => {
    const onSalvar = vi.fn(async () => {
      throw new ApiError(409, 'Conflito', detalhe)
    })
    renderNaRota(<AlunoModal onFechar={vi.fn()} onSalvar={onSalvar} onSalvo={vi.fn()} />)
    await userEvent.type(screen.getByLabelText(/^Nome completo/), 'Ana Souza')
    await userEvent.type(screen.getByLabelText(/^Matrícula/), '2026001')
    await userEvent.type(screen.getByLabelText(/^CPF/), '52998224725')
    await userEvent.type(screen.getByLabelText(/^E-mail/), 'ana@escola.com')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }))

    expect(await screen.findByText(mensagem)).toBeInTheDocument()
    expect(screen.getByLabelText(rotulo)).toHaveFocus()
    expect(screen.getByLabelText(rotulo)).toBeInvalid()
  })
})
