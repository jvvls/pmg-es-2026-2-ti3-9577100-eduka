import { useCallback, useMemo, useState } from 'react'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { Dica } from '../../../../components/ui/Dica/Dica'
import { Aviso } from '../../../../components/ui/Aviso/Aviso'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { BarraFiltros, CampoBusca } from '../../../../components/ui/Filtros/Filtros'
import f from '../../../../components/ui/Filtros/Filtros.module.css'
import { Moldura, Tabela } from '../../../../components/ui/Tabela/Tabela'
import t from '../../../../components/ui/Tabela/Tabela.module.css'
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao'
import { Select, type OpcaoSelect } from '../../../../components/formulario/Select/Select'
import { useCarregamento } from '../../../../hooks/useCarregamento'
import { useListaPaginada, type PaginaDoBackend } from '../../../../hooks/usePaginacao'
import { useTermoAdiado } from '../../../../hooks/useTermoAdiado'
import { ApiError } from '../../../../services/api'
import type { PerfilUsuario } from '../../../../services/acesso/authService'
import { listarEscolas } from '../../../../services/escola/escolaService'
import {
  ativarUsuarioDaPlataforma,
  inativarUsuarioDaPlataforma,
  listarUsuariosDaPlataforma,
  reenviarAcessoDaPlataforma,
} from '../../../../services/acesso/usuarioPlataformaService'
import {
  ROTULOS_PERFIL_PLATAFORMA,
  type FiltrosUsuariosPlataforma,
  type UsuarioPlataforma,
} from '../../../../types/acesso/usuarioPlataforma'
import type { Escola } from '../../../../types/escola/escola'
import { plural } from '../../../../utils/formatters'
import { SuperAdminLayout } from '../../layouts/SuperAdminLayout'

const SEM_ESCOLAS: Escola[] = []

const DATA_E_HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function dataEHora(instante: string): string {
  return DATA_E_HORA.format(new Date(instante)).replace(', ', ' às ')
}

const OPCOES_PERFIL: OpcaoSelect<PerfilUsuario | ''>[] = [
  { valor: '', rotulo: 'Todos os perfis' },
  ...(Object.keys(ROTULOS_PERFIL_PLATAFORMA) as PerfilUsuario[]).map((valor) => ({
    valor,
    rotulo: ROTULOS_PERFIL_PLATAFORMA[valor],
  })),
]

const OPCOES_SITUACAO: OpcaoSelect<FiltrosUsuariosPlataforma['ativo']>[] = [
  { valor: '', rotulo: 'Ativos e inativos' },
  { valor: 'true', rotulo: 'Só ativos' },
  { valor: 'false', rotulo: 'Só inativos' },
]

type FiltrosSemBusca = Omit<FiltrosUsuariosPlataforma, 'busca'>

const SEM_FILTROS: FiltrosSemBusca = { escolaId: '', perfil: '', ativo: '' }

function opcoesDeEscola(escolas: Escola[]): OpcaoSelect<string>[] {
  return [
    { valor: '', rotulo: 'Todas as escolas' },
    ...[...escolas]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((escola) => ({ valor: escola.id, rotulo: escola.nome })),
  ]
}

function mensagemDeErro(e: unknown, falha: string, reenvio: boolean): string {
  if (e instanceof ApiError && e.codigo === 'LIMITE_USUARIOS_ATINGIDO') return e.message
  // No reenvio, o 409 é de quem já trocou a senha provisória.
  if (reenvio && e instanceof ApiError && e.status === 409) {
    return `${falha} Ele já definiu a própria senha e entra normalmente; se esqueceu, use "Esqueceu sua senha?" no login.`
  }
  return `${falha}${e instanceof ApiError ? ` ${e.message}` : ''}`
}

/**
 * Usuários da plataforma (S5-14): os logins de todas as escolas, para o Super
 * Admin achar um acesso e ver se ele está ativo e quando entrou. Ele gere o
 * do gestor (MASTER), que é quem ele cria: inativar, reativar e reenviar o
 * primeiro acesso. Equipe, professores e alunos são geridos pela escola.
 */
export function Usuarios() {
  const [filtros, setFiltros] = useState<FiltrosSemBusca>(SEM_FILTROS)
  const [texto, setTexto] = useState('')
  const busca = useTermoAdiado(texto)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  // O filtro por escola não pode travar a tela: sem a lista, ele só fica com "Todas as escolas".
  const { dados: escolas } = useCarregamento(listarEscolas, SEM_ESCOLAS, '')
  const opcoesEscola = useMemo(() => opcoesDeEscola(escolas), [escolas])

  // Filtro ou busca nova é outra consulta: o useListaPaginada volta sozinho para a primeira página.
  const buscar = useCallback(
    (pagina: number, tamanho: number, signal: AbortSignal) =>
      listarUsuariosDaPlataforma({ ...filtros, busca }, pagina, tamanho, signal),
    [filtros, busca],
  )
  const { dados, paginacao, carregando, atualizando, erro, recarregar, topo } = useListaPaginada<
    PaginaDoBackend<UsuarioPlataforma>,
    HTMLElement
  >(buscar, 'Não foi possível carregar os usuários.')

  const filtrando = Object.values(filtros).some(Boolean) || busca !== ''

  function filtrar(mudanca: Partial<FiltrosSemBusca>) {
    setFiltros((atuais) => ({ ...atuais, ...mudanca }))
  }

  async function acao(
    usuario: UsuarioPlataforma,
    executar: () => Promise<unknown>,
    ok: string,
    falha: string,
    reenvio = false,
  ) {
    setSucesso(null)
    setErroAcao(null)
    setOcupadoId(usuario.id)
    try {
      await executar()
      setSucesso(ok)
      recarregar()
    } catch (e) {
      setErroAcao(mensagemDeErro(e, falha, reenvio))
      recarregar()
    } finally {
      setOcupadoId(null)
    }
  }

  function alternar(usuario: UsuarioPlataforma) {
    return acao(
      usuario,
      () => (usuario.ativo ? inativarUsuarioDaPlataforma(usuario.id) : ativarUsuarioDaPlataforma(usuario.id)),
      usuario.ativo
        ? `O acesso de ${usuario.login} foi inativado e não entra mais no Eduka.`
        : `O acesso de ${usuario.login} foi reativado.`,
      `Não foi possível ${usuario.ativo ? 'inativar' : 'reativar'} o acesso de ${usuario.login}.`,
    )
  }

  function reenviar(usuario: UsuarioPlataforma) {
    return acao(
      usuario,
      () => reenviarAcessoDaPlataforma(usuario.id),
      `O primeiro acesso foi reenviado para ${usuario.login}, com uma nova senha provisória.`,
      `Não foi possível reenviar o acesso de ${usuario.login}.`,
      true,
    )
  }

  return (
    <SuperAdminLayout
      titulo="Usuários"
      subtitulo={
        dados && !erro
          ? `${dados.totalElementos} ${plural(dados.totalElementos, 'login', 'logins')}${filtrando ? ' para os filtros' : ' na plataforma'}. Você gere o acesso do gestor de cada escola; os demais são geridos pela escola.`
          : 'Os logins de todas as escolas. Você gere o acesso do gestor de cada escola; os demais são geridos pela escola.'
      }
    >
      {sucesso && <Aviso tom="sucesso">{sucesso}</Aviso>}
      {erroAcao && <Aviso tom="erro">{erroAcao}</Aviso>}

      <BarraFiltros aria-label="Filtros dos usuários">
        <CampoBusca
          rotulo="Buscar pelo login (e-mail)"
          placeholder="Buscar pelo login (e-mail)"
          valor={texto}
          onChange={setTexto}
        />
        <Select<string>
          aria-label="Filtrar por escola"
          opcoes={opcoesEscola}
          valor={filtros.escolaId}
          onChange={(escolaId) => filtrar({ escolaId })}
          className={`${f.controle} ${filtros.escolaId ? f.controleAtivo : ''}`}
        />
        <Select<PerfilUsuario | ''>
          aria-label="Filtrar por perfil"
          opcoes={OPCOES_PERFIL}
          valor={filtros.perfil}
          onChange={(perfil) => filtrar({ perfil })}
          className={`${f.controle} ${filtros.perfil ? f.controleAtivo : ''}`}
        />
        <Select<FiltrosUsuariosPlataforma['ativo']>
          aria-label="Filtrar por situação"
          opcoes={OPCOES_SITUACAO}
          valor={filtros.ativo}
          onChange={(ativo) => filtrar({ ativo })}
          className={`${f.controle} ${filtros.ativo ? f.controleAtivo : ''}`}
        />
        {filtrando && (
          <Button
            size="sm"
            onClick={() => {
              setFiltros(SEM_FILTROS)
              setTexto('')
            }}
          >
            Limpar filtros
          </Button>
        )}
      </BarraFiltros>

      <Moldura ref={topo} aria-label="Usuários" aria-busy={carregando || atualizando}>
        {dados && dados.conteudo.length > 0 && (
          <Tabela legenda="Logins da plataforma, em ordem de login" larguraMinima={860}>
            <thead>
              <tr>
                <th scope="col">Login</th>
                <th scope="col">Escola</th>
                <th scope="col">Último acesso</th>
                <th scope="col">Situação</th>
                <th scope="col" className={t.acoes}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {dados.conteudo.map((usuario) => (
                <tr key={usuario.id} className={usuario.ativo ? undefined : t.inativa}>
                  <td className={t.principal}>
                    <span>{usuario.login}</span>
                    <span className={t.subtexto}>{ROTULOS_PERFIL_PLATAFORMA[usuario.perfil]}</span>
                  </td>
                  <td data-rotulo="Escola">{usuario.escolaNome ?? 'Plataforma'}</td>
                  <td data-rotulo="Último acesso" className={t.semQuebra}>
                    {usuario.ultimoAcessoEm ? dataEHora(usuario.ultimoAcessoEm) : 'Nunca entrou'}
                  </td>
                  <td data-rotulo="Situação">
                    <Situacao usuario={usuario} />
                  </td>
                  <td className={t.acoes}>
                    {usuario.gerenciavel ? (
                      <>
                        {usuario.ativo && usuario.aguardandoPrimeiroAcesso && (
                          <Button
                            size="sm"
                            icon="mail"
                            disabled={ocupadoId === usuario.id}
                            onClick={() => reenviar(usuario)}
                          >
                            Reenviar acesso
                          </Button>
                        )}
                        <Dica texto={usuario.ativo ? 'O login para de funcionar; o cadastro continua' : null}>
                          <Button
                            size="sm"
                            icon={usuario.ativo ? 'pause' : 'check'}
                            disabled={ocupadoId === usuario.id}
                            onClick={() => alternar(usuario)}
                          >
                            {usuario.ativo ? 'Inativar' : 'Reativar'}
                          </Button>
                        </Dica>
                      </>
                    ) : (
                      <span className={t.secundario}>
                        {usuario.perfil === 'SUPER_ADMIN' ? '—' : 'Gerido pela escola'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}

        {carregando && <Estado tipo="carregando">Carregando os usuários…</Estado>}
        {erro && (
          <Estado tipo="erro" onTentarDeNovo={recarregar}>
            {erro}
          </Estado>
        )}
        {!erro && dados && dados.conteudo.length === 0 && (
          <Estado tipo="vazio">
            {filtrando ? 'Nenhum login encontrado para os filtros.' : 'Nenhum login cadastrado ainda.'}
          </Estado>
        )}
      </Moldura>

      {paginacao && !erro && <Paginacao paginacao={paginacao} rotulo="Páginas dos usuários" carregando={atualizando} />}
    </SuperAdminLayout>
  )
}

function Situacao({ usuario }: { usuario: UsuarioPlataforma }) {
  if (!usuario.ativo) return <Badge tone="neutral">Inativo</Badge>
  if (usuario.aguardandoPrimeiroAcesso) return <Badge tone="warning">Aguardando acesso</Badge>
  return (
    <Badge tone="success" icon="check">
      Ativo
    </Badge>
  )
}
