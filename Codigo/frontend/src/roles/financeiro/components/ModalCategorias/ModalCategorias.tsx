import { useState, type FormEvent } from 'react'
import { Campo } from '../../../../components/formulario/Campo/Campo'
import { Modal, ModalAlerta } from '../../../../components/modal/Modal/Modal'
import { Aviso } from '../../../../components/ui/Aviso/Aviso'
import { Button } from '../../../../components/ui/Button/Button'
import { useAlterado } from '../../../../hooks/useAlterado'
import { ApiError } from '../../../../services/api'
import { criarCategoriaDespesa } from '../../../../services/financeiro/despesaService'
import type { CategoriaDespesa } from '../../../../types/financeiro/despesa'
import styles from './ModalCategorias.module.css'

// Limite da coluna NOME (V31).
const MAX_NOME = 80

type ModalCategoriasProps = {
  categorias: CategoriaDespesa[]
  onCriada: (categoria: CategoriaDespesa) => void
  onFechar: () => void
}

function mensagemErro(erro: unknown): string {
  if (erro instanceof ApiError && erro.status === 409) return 'A escola já tem uma categoria com esse nome.'
  if (erro instanceof ApiError) return erro.detalhe ?? erro.message
  return 'Erro inesperado ao salvar a categoria.'
}

/** Gerenciar categorias (IU21): as categorias de despesa da escola e o cadastro de uma nova. */
export function ModalCategorias({ categorias, onCriada, onFechar }: ModalCategoriasProps) {
  const [nome, setNome] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setSucesso(null)
    const limpo = nome.trim()
    if (!limpo) {
      setErro('Informe o nome da categoria.')
      return
    }
    setErro(null)
    setSalvando(true)
    try {
      const criada = await criarCategoriaDespesa(limpo)
      onCriada(criada)
      setNome('')
      setSucesso(`Categoria "${criada.nome}" criada.`)
    } catch (e) {
      setErro(mensagemErro(e))
    } finally {
      setSalvando(false)
    }
  }

  const ordenadas = [...categorias].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

  const alterado = useAlterado(nome.trim())

  return (
    <Modal
      titulo="Categorias de despesa"
      subtitulo="As categorias aparecem no lançamento e nos relatórios."
      tamanho="medio"
      ocupado={salvando}
      alterado={alterado}
      onFechar={onFechar}
      onEnviar={enviar}
      rodape={(fechar) => (
        <>
          <Button onClick={fechar} disabled={salvando}>
            Fechar
          </Button>
          <Button type="submit" variant="primary" icon="plus" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Adicionar categoria'}
          </Button>
        </>
      )}
    >
      <div className={styles.conteudo}>
        <ul className={styles.lista} aria-label="Categorias da escola">
          {ordenadas.map((categoria) => (
            <li key={categoria.id}>{categoria.nome}</li>
          ))}
        </ul>
        <Campo label="Nova categoria">
          {(campo) => (
            <input
              {...campo}
              maxLength={MAX_NOME}
              placeholder="Ex.: Transporte"
              value={nome}
              aria-invalid={erro !== null}
              onChange={(e) => {
                setNome(e.target.value)
                setErro(null)
              }}
            />
          )}
        </Campo>
        {erro && <ModalAlerta>{erro}</ModalAlerta>}
        {sucesso && <Aviso tom="sucesso">{sucesso}</Aviso>}
      </div>
    </Modal>
  )
}
