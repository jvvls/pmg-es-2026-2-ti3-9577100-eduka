import { ptBR } from 'react-day-picker/locale'

/** O pt-BR do calendário, com o acento que falta na abreviação de sábado ("sab"). */
export const LOCALE_CALENDARIO: typeof ptBR = {
  ...ptBR,
  localize: {
    ...ptBR.localize,
    day: (dia, opcoes) => ptBR.localize.day(dia, opcoes).replace(/^sab$/, 'sáb'),
  },
}
