import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { simularApi } from '../../../../test/api'
import { escolherDia } from '../../../../test/calendario'
import { logarComo } from '../../../../test/sessao'
import type { Matricula } from '../../../../types/academico/matricula'
import { NovaCobranca } from './NovaCobranca'

const ANA = { id: 'aluno-1', nome: 'Ana Souza', matricula: '2026001', genero: null }

function matricula(id: string, cursoNome: string, status: Matricula['status'] = 'ATIVA'): Matricula {
  return {
    id,
    alunoId: ANA.id,
    alunoNome: ANA.nome,
    alunoNumeroMatricula: ANA.matricula,
    turmaId: 1,
    turmaNome: 'Turma A',
    turno: 'MATUTINO',
    periodoLetivoId: 1,
    periodoLetivoNome: '2026/2',
    cursoId: 1,
    cursoNome,
    status,
    dataMatricula: '2026-02-01',
    observacao: null,
    criadoEm: '2026-02-01T12:00:00Z',
    atualizadoEm: null,
  }
}

function backend(matriculas: Matricula[]) {
  return simularApi(({ metodo, caminho }) => {
    if (caminho === '/alunos') return { corpo: [ANA] }
    if (caminho === '/matriculas?alunoId=aluno-1') return { corpo: matriculas }
    if (metodo === 'POST' && caminho === '/cobrancas') return { status: 201, corpo: { id: 'cob-1' } }
    return undefined
  })
}

async function preencherEEnviar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByLabelText(/Valor/), '420,00')
  await escolherDia(usuario, screen.getByLabelText(/Vencimento/), new Date())
  await usuario.click(screen.getByRole('button', { name: 'Criar cobrança' }))
}

function abrirTela(url = '/financeiro/cobrancas/nova') {
  const router = createMemoryRouter(
    [
      { path: '/financeiro/cobrancas/nova', element: <NovaCobranca /> },
      { path: '/financeiro/cobrancas', element: <p>Lista de cobranças</p> },
      { path: '/login', element: <p>Tela de login</p> },
    ],
    { initialEntries: [url] },
  )
  render(<RouterProvider router={router} />)
}

async function abrirComAna(usuario: ReturnType<typeof userEvent.setup>) {
  abrirTela()
  await usuario.click(await screen.findByRole('button', { name: /Ana Souza/ }))
}

describe('NovaCobranca', () => {
  it('grava o tipo escolhido, que agrupa os relatórios financeiros', async () => {
    const chamadas = backend([matricula('mat-1', 'Ensino Médio')])
    const usuario = userEvent.setup()

    await abrirComAna(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Material' }))
    await preencherEEnviar(usuario)

    const criar = chamadas.find((c) => c.metodo === 'POST')
    expect(criar?.corpo).toMatchObject({ alunoId: 'aluno-1', tipo: 'MATERIAL', valor: 420 })
  })

  it('com uma matrícula só não pergunta: o backend liga a cobrança a ela', async () => {
    const chamadas = backend([matricula('mat-1', 'Ensino Médio'), matricula('mat-2', 'Inglês', 'CONCLUIDA')])
    const usuario = userEvent.setup()

    await abrirComAna(usuario)
    await preencherEEnviar(usuario)

    expect(screen.queryByRole('combobox', { name: /Matrícula que recebe/ })).not.toBeInTheDocument()
    const criar = chamadas.find((c) => c.metodo === 'POST')
    expect(criar?.corpo).not.toHaveProperty('matriculaId')
  })

  it('com mais de uma matrícula exige a escolha e envia a escolhida', async () => {
    const chamadas = backend([matricula('mat-1', 'Ensino Médio'), matricula('mat-2', 'Inglês')])
    const usuario = userEvent.setup()

    await abrirComAna(usuario)
    const seletor = await screen.findByRole('combobox', { name: /Matrícula que recebe/ })
    await preencherEEnviar(usuario)

    expect(await screen.findByText(/escolha a que recebe a cobrança/)).toBeInTheDocument()
    expect(chamadas.some((c) => c.metodo === 'POST')).toBe(false)

    await usuario.click(seletor)
    await usuario.click(screen.getByRole('option', { name: 'Inglês · Turma A' }))
    await usuario.click(screen.getByRole('button', { name: 'Criar cobrança' }))

    const criar = chamadas.find((c) => c.metodo === 'POST')
    expect(criar?.corpo).toMatchObject({ alunoId: 'aluno-1', matriculaId: 'mat-2' })
  })

  it('com mais de uma matrícula aceita a cobrança avulsa, sem curso', async () => {
    const chamadas = backend([matricula('mat-1', 'Ensino Médio'), matricula('mat-2', 'Inglês')])
    const usuario = userEvent.setup()

    await abrirComAna(usuario)
    await usuario.click(await screen.findByRole('combobox', { name: /Matrícula que recebe/ }))
    await usuario.click(screen.getByRole('option', { name: 'Cobrança avulsa (sem curso)' }))
    await preencherEEnviar(usuario)

    const criar = chamadas.find((c) => c.metodo === 'POST')
    expect(criar?.corpo).not.toHaveProperty('matriculaId')
  })

  it('aberta pela aba Financeiro do aluno, já vem com ele escolhido', async () => {
    const chamadas = backend([matricula('mat-1', 'Ensino Médio')])
    const usuario = userEvent.setup()
    abrirTela('/financeiro/cobrancas/nova?aluno=aluno-1')

    expect(await screen.findByRole('button', { name: /Ana Souza/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/Aluno selecionado:/)).toHaveTextContent('Aluno selecionado: Ana Souza · Matrícula 2026001')
    await preencherEEnviar(usuario)

    const criar = chamadas.find((c) => c.metodo === 'POST')
    expect(criar?.corpo).toMatchObject({ alunoId: 'aluno-1', valor: 420 })
  })

  it('aluno do endereço que não pode receber cobrança não fica escolhido', async () => {
    const chamadas = backend([])
    abrirTela('/financeiro/cobrancas/nova?aluno=anonimizado')

    expect(await screen.findByRole('button', { name: /Ana Souza/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByText(/Aluno selecionado:/)).not.toBeInTheDocument()
    expect(chamadas.some((c) => c.caminho.startsWith('/matriculas'))).toBe(false)
  })

  it('sem aluno, o erro aparece junto da busca, que recebe o foco', async () => {
    backend([])
    abrirTela()
    await screen.findByRole('button', { name: /Ana Souza/ })

    await userEvent.click(screen.getByRole('button', { name: 'Criar cobrança' }))

    const busca = screen.getByRole('searchbox', { name: /procurar aluno/i })
    const erro = screen.getByText('Selecione o aluno que vai receber a cobrança.')
    expect(busca).toHaveFocus()
    expect(busca).toHaveAccessibleDescription('Selecione o aluno que vai receber a cobrança.')
    expect(screen.getByRole('region', { name: 'Aluno' })).toContainElement(erro)
  })

  it('vazia, mostra todos os erros de uma vez, com o foco no primeiro', async () => {
    const chamadas = backend([])
    abrirTela()
    await screen.findByRole('button', { name: /Ana Souza/ })
    await userEvent.clear(screen.getByLabelText(/Descrição/))

    await userEvent.click(screen.getByRole('button', { name: 'Criar cobrança' }))

    expect(screen.getByText('Selecione o aluno que vai receber a cobrança.')).toBeInTheDocument()
    expect(screen.getByLabelText(/Valor/)).toHaveAccessibleDescription(/Informe um valor maior que zero/)
    expect(screen.getByLabelText(/Vencimento/)).toHaveAccessibleDescription('Informe a data de vencimento.')
    expect(screen.getByLabelText(/Descrição/)).toHaveAccessibleDescription('Informe a descrição da cobrança.')
    expect(screen.getByRole('searchbox', { name: /procurar aluno/i })).toHaveFocus()

    await userEvent.type(screen.getByLabelText(/Valor/), '10')
    expect(screen.queryByText(/Informe um valor maior que zero/)).not.toBeInTheDocument()
    expect(screen.getByText('Informe a data de vencimento.')).toBeInTheDocument()
    expect(chamadas.some((c) => c.metodo === 'POST')).toBe(false)
  })

  describe('sair sem criar', () => {
    beforeEach(() => logarComo('FINANCEIRO'))
    afterEach(() => localStorage.clear())

    it('com algo preenchido, "Voltar" pergunta antes', async () => {
      backend([])
      abrirTela()
      await userEvent.type(await screen.findByLabelText(/Valor/), '420')

      await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
      const pergunta = await screen.findByRole('dialog', { name: 'Sair sem salvar?' })
      await userEvent.click(within(pergunta).getByRole('button', { name: 'Continuar editando' }))
      expect(screen.getByLabelText(/Valor/)).toHaveValue('420')

      await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
      await userEvent.click(await screen.findByRole('button', { name: 'Sair sem salvar' }))
      expect(await screen.findByText('Lista de cobranças')).toBeInTheDocument()
    })

    it('com algo preenchido, o "Sair" da conta pergunta antes de encerrar a sessão', async () => {
      backend([])
      abrirTela()
      await userEvent.type(await screen.findByLabelText(/Valor/), '420')

      await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
      const pergunta = await screen.findByRole('dialog', { name: 'Sair sem salvar?' })
      await userEvent.click(within(pergunta).getByRole('button', { name: 'Continuar editando' }))
      expect(screen.getByLabelText(/Valor/)).toHaveValue('420')
      expect(localStorage.getItem('eduka.accessToken')).not.toBeNull()

      await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
      await userEvent.click(await screen.findByRole('button', { name: 'Sair sem salvar' }))
      expect(await screen.findByText('Tela de login')).toBeInTheDocument()
      expect(localStorage.getItem('eduka.accessToken')).toBeNull()
    })

    it('sem mexer em nada, volta direto', async () => {
      backend([])
      abrirTela()
      await screen.findByRole('button', { name: /Ana Souza/ })

      await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
      expect(await screen.findByText('Lista de cobranças')).toBeInTheDocument()
    })

    it('depois de criar, vai para a lista sem perguntar', async () => {
      backend([matricula('mat-1', 'Ensino Médio')])
      const usuario = userEvent.setup()
      await abrirComAna(usuario)
      await preencherEEnviar(usuario)

      expect(await screen.findByText('Lista de cobranças')).toBeInTheDocument()
    })
  })
})
