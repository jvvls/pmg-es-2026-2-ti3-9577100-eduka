import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { simularApi } from '../../../test/api'
import type { EscolaRequest } from '../../../types/escola/escola'
import { useEscolas } from './useEscolas'

describe('useEscolas', () => {
  it('a escola recém-cadastrada já vem com o uso, sem recarregar a página', async () => {
    const ids: string[] = []
    simularApi(({ metodo, caminho }) => {
      if (metodo === 'POST' && caminho === '/escolas') {
        ids.push('nova')
        return { status: 201, corpo: { id: 'nova', nome: 'Escola Nova' } }
      }
      if (caminho === '/escolas/uso') return { corpo: ids.map((escolaId) => ({ escolaId, alunos: 0, usuariosAtivos: 1 })) }
      if (caminho === '/escolas') return { corpo: [] }
      return undefined
    })
    const { result } = renderHook(() => useEscolas())
    await waitFor(() => expect(result.current.carregando).toBe(false))

    await act(async () => {
      await result.current.cadastrar({ nome: 'Escola Nova' } as EscolaRequest)
    })

    await waitFor(() => expect(result.current.uso.nova?.usuariosAtivos).toBe(1))
    expect(result.current.escolas).toHaveLength(1)
  })
})
