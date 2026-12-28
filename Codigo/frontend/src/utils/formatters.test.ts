import { describe, expect, it } from 'vitest'
import { correspondeBusca, lerInteiro } from './formatters'

describe('correspondeBusca', () => {
  it.each(['natalia', 'NATÁLIA', ' mélo ', '2026'])('"%s" acha Natália Melo', (busca) => {
    expect(correspondeBusca(busca, 'Natália Melo', null, '2026-0006')).toBe(true)
  })

  it('busca vazia mostra todos; o que não está em nenhum texto, não', () => {
    expect(correspondeBusca('  ', 'Natália')).toBe(true)
    expect(correspondeBusca('cecilia', 'Natália', undefined)).toBe(false)
  })
})

describe('lerInteiro', () => {
  it.each([
    ['80', 80],
    ['1.500', 1500],
    ['0', 0],
  ])('lê %s', (texto, valor) => expect(lerInteiro(texto)).toBe(valor))

  it.each(['-5', '2.5', '1,5', 'abc', ''])('recusa "%s"', (texto) => expect(lerInteiro(texto)).toBeNaN())
})
