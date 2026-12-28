import { useRef, useState, type FormEvent } from 'react'
import { Campo } from '../../components/formulario/Campo/Campo'
import { Aviso } from '../../components/ui/Aviso/Aviso'
import { Button } from '../../components/ui/Button/Button'
import { EMAIL_SUPORTE, mailtoSuporte } from '../../config/suporte'
import { somenteDigitos } from '../../utils/formatters'

type Campos = { nome: string; escola: string; contato: string }
type Erros = Partial<Record<keyof Campos, string>>

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** E-mail, ou telefone com DDD (10 ou 11 dígitos, com ou sem o +55). */
function contatoValido(contato: string): boolean {
  if (EMAIL_REGEX.test(contato)) return true
  return /^[\d\s()+.-]+$/.test(contato) && /^(55)?\d{10,11}$/.test(somenteDigitos(contato))
}

/**
 * "Quero uma demonstração": ainda não há backend para esses pedidos, então
 * abre o programa de e-mail com a mensagem pronta. Quem não tem um vê na tela
 * para onde escrever.
 */
export function FormularioDemonstracao() {
  const formRef = useRef<HTMLFormElement>(null)
  const [campos, setCampos] = useState<Campos>({ nome: '', escola: '', contato: '' })
  const [erros, setErros] = useState<Erros>({})
  const [pedido, setPedido] = useState(false)

  function alterar(campo: keyof Campos, valor: string) {
    setCampos((atuais) => ({ ...atuais, [campo]: valor }))
    setErros((atuais) => ({ ...atuais, [campo]: undefined }))
    setPedido(false)
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const novos: Erros = {}
    if (!campos.nome.trim()) novos.nome = 'Informe o seu nome.'
    if (!campos.escola.trim()) novos.escola = 'Informe o nome da escola.'
    if (!campos.contato.trim()) novos.contato = 'Informe um e-mail ou telefone.'
    else if (!contatoValido(campos.contato.trim())) {
      novos.contato = 'Informe um e-mail válido ou um telefone com DDD.'
    }
    setErros(novos)
    const primeiro = Object.keys(novos)[0]
    if (primeiro) {
      formRef.current?.querySelector<HTMLElement>(`[name="${primeiro}"]`)?.focus()
      return
    }
    setPedido(true)
    window.location.href = mailtoSuporte(
      'Quero uma demonstração do Eduka',
      `Nome: ${campos.nome.trim()}\nEscola: ${campos.escola.trim()}\nContato: ${campos.contato.trim()}`,
    )
  }

  return (
    <form ref={formRef} noValidate onSubmit={enviar}>
      <Campo label="Seu nome" erro={erros.nome} obrigatorio>
        {(props) => (
          <input
            {...props}
            name="nome"
            placeholder="Nome completo"
            autoComplete="name"
            value={campos.nome}
            onChange={(e) => alterar('nome', e.target.value)}
          />
        )}
      </Campo>
      <Campo label="Escola" erro={erros.escola} obrigatorio>
        {(props) => (
          <input
            {...props}
            name="escola"
            placeholder="Nome da escola"
            autoComplete="organization"
            value={campos.escola}
            onChange={(e) => alterar('escola', e.target.value)}
          />
        )}
      </Campo>
      <Campo label="E-mail ou telefone" erro={erros.contato} obrigatorio>
        {(props) => (
          <input
            {...props}
            name="contato"
            placeholder="Como podemos falar com você"
            value={campos.contato}
            onChange={(e) => alterar('contato', e.target.value)}
          />
        )}
      </Campo>
      <Button type="submit">Quero uma demonstração</Button>
      {pedido ? (
        <Aviso tom="info" role="status">
          Abrimos o seu programa de e-mail com o pedido pronto: falta só enviar. Se nada abriu, escreva para{' '}
          <a href={`mailto:${EMAIL_SUPORTE}`}>{EMAIL_SUPORTE}</a>.
        </Aviso>
      ) : (
        <p>
          O pedido sai pelo seu programa de e-mail. Se preferir, escreva para{' '}
          <a href={`mailto:${EMAIL_SUPORTE}`}>{EMAIL_SUPORTE}</a>.
        </p>
      )}
    </form>
  )
}
