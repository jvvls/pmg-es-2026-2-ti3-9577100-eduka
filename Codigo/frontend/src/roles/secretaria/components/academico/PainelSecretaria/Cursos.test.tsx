import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../../../services/api'
import { Cursos } from './Cursos'
import { cadastroDuplicado } from './erros'
import { renderNaRota } from '../../../../../test/rota'

describe('cadastro repetido', () => {
  it.each([
    ['Ja existe curso com este codigo nesta escola', 'codigo', 'Já existe um curso com este código.'],
    ['Ja existe disciplina com este nome neste curso', 'nome', 'Já existe uma disciplina com este nome.'],
    ['Ja existe periodo letivo com este nome nesta escola', 'nome', 'Já existe um período letivo com este nome.'],
    [
      'Ja existe turma com este nome no mesmo curso, periodo letivo e turno',
      'nome',
      'Já existe uma turma com este nome no mesmo curso, período letivo e turno.',
    ],
  ])('%s', (detalhe, campo, mensagem) => {
    expect(cadastroDuplicado(new ApiError(409, 'Conflito', detalhe))).toEqual({ campo, mensagem })
  })

  it('outro 409 (registro em uso) não é repetição', () => {
    expect(cadastroDuplicado(new ApiError(409, 'Conflito', 'O curso tem turmas'))).toBeNull()
  })

  it('o erro aparece no campo repetido, que recebe o foco, sem mensagem geral', async () => {
    const onCadastrar = vi.fn(async () => {
      throw new ApiError(409, 'Conflito', 'Ja existe curso com este codigo nesta escola')
    })
    renderNaRota(<Cursos cursos={[]} onCadastrar={onCadastrar} onAtualizar={vi.fn()} onExcluir={vi.fn()} />)
    await userEvent.click(screen.getAllByRole('button', { name: /novo curso/i })[0])
    await userEvent.type(screen.getByLabelText('Código'), 'EM')
    await userEvent.type(screen.getByLabelText(/Nome do curso/), 'Ensino Médio')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar curso' }))

    expect(await screen.findByText('Já existe um curso com este código.')).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.getByLabelText('Código')).toHaveFocus())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
