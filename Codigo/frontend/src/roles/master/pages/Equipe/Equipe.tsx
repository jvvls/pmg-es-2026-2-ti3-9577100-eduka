import { useState } from 'react'
import { Aviso } from '../../../../components/ui/Aviso/Aviso'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { Dica } from '../../../../components/ui/Dica/Dica'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { BarraFiltros, CampoBusca, Opcoes } from '../../../../components/ui/Filtros/Filtros'
import { MenuBotao, type ItemMenu } from '../../../../components/ui/MenuBotao/MenuBotao'
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao'
import { StatCard, StatCards } from '../../../../components/ui/StatCard/StatCard'
import { Moldura, Tabela } from '../../../../components/ui/Tabela/Tabela'
import t from '../../../../components/ui/Tabela/Tabela.module.css'
import { usePaginacao } from '../../../../hooks/usePaginacao'
import { ApiError } from '../../../../services/api'
import { reenviarAcessoEquipe } from '../../../../services/escola/equipeService'
import { ROTULOS_PERFIL_EQUIPE, type MembroEquipe, type MembroEquipeRequest, type PerfilEquipe } from '../../../../types/escola/equipe'
import { plural } from '../../../../utils/formatters'
import { CadastroEquipeModal } from '../../components/CadastroEquipeModal/CadastroEquipeModal'
import { useEquipe } from '../../hooks/useEquipe'
import { MasterLayout } from '../../layouts/MasterLayout'

type Filtro = 'TODOS' | PerfilEquipe

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: 'TODOS', rotulo: 'Todos' },
  { valor: 'SECRETARIA', rotulo: 'Secretaria' },
  { valor: 'FINANCEIRO', rotulo: 'Financeiro' },
]

function correspondeBusca(membro: MembroEquipe, busca: string): boolean {
  const termo = busca.trim().toLowerCase()
  if (!termo) return true
  return membro.nome.toLowerCase().includes(termo) || (membro.email ?? '').toLowerCase().includes(termo)
}

/**
 * As ações raras da linha, no menu "⋯": reenviar o acesso (só a quem está
 * ativo e ainda não entrou) e inativar ou reativar. Editar fica à vista.
 */
function maisAcoesDoMembro(
  membro: MembroEquipe,
  reenviar: (membro: MembroEquipe) => void,
  alternar: (membro: MembroEquipe) => void,
): ItemMenu[] {
  const itens: ItemMenu[] = []
  if (membro.ativo && membro.aguardandoPrimeiroAcesso) {
    itens.push({
      id: 'reenviar',
      rotulo: 'Reenviar acesso',
      descricao: 'Gera uma nova senha provisória e manda o e-mail de novo',
      icone: 'mail',
      onSelecionar: () => reenviar(membro),
    })
  }
  itens.push({
    id: 'alternar',
    rotulo: membro.ativo ? 'Inativar' : 'Reativar',
    descricao: membro.ativo ? 'O login para de funcionar; o cadastro continua' : 'O login volta a funcionar',
    icone: membro.ativo ? 'pause' : 'check',
    onSelecionar: () => alternar(membro),
  })
  return itens
}

/** A edição manda os mesmos campos, menos o perfil, que não muda. */
function semPerfil({ perfil: _perfil, ...dados }: MembroEquipeRequest) {
  return dados
}

/**
 * Equipe da escola (MASTER): quem trabalha como secretaria e financeiro.
 * Cadastrar manda o primeiro acesso por e-mail; inativar tira o login.
 */
export function Equipe() {
  const { equipe, carregando, erro, recarregar, cadastrar, atualizar, alternarSituacao } = useEquipe()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('TODOS')
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [editando, setEditando] = useState<MembroEquipe | null>(null)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)
  const [erroAcao, setErroAcao] = useState<string | null>(null)

  const visiveis = equipe.filter((m) => (filtro === 'TODOS' || m.perfil === filtro) && correspondeBusca(m, busca))
  const ativos = (perfil: PerfilEquipe) => equipe.filter((m) => m.ativo && m.perfil === perfil).length
  const aguardando = equipe.filter((m) => m.ativo && m.aguardandoPrimeiroAcesso).length
  const { paginacao, topo } = usePaginacao<MembroEquipe, HTMLElement>(visiveis, { reiniciarCom: `${busca}|${filtro}` })

  function limparAvisos() {
    setSucesso(null)
    setErroAcao(null)
  }

  async function acao(membro: MembroEquipe, executar: () => Promise<unknown>, ok: string, falha: string) {
    limparAvisos()
    setOcupadoId(membro.id)
    try {
      await executar()
      setSucesso(ok)
    } catch (e) {
      setErroAcao(`${falha}${e instanceof ApiError ? ` ${e.message}` : ''}`)
    } finally {
      setOcupadoId(null)
    }
  }

  function alternar(membro: MembroEquipe) {
    return acao(
      membro,
      () => alternarSituacao(membro),
      membro.ativo
        ? `Acesso de "${membro.nome}" inativado: não entra mais no Eduka.`
        : `Acesso de "${membro.nome}" reativado: volta a entrar no Eduka.`,
      `Não foi possível ${membro.ativo ? 'inativar' : 'reativar'} "${membro.nome}".`,
    )
  }

  function reenviar(membro: MembroEquipe) {
    return acao(
      membro,
      () => reenviarAcessoEquipe(membro.id),
      `O acesso foi reenviado para ${membro.email ?? membro.login}.`,
      `Não foi possível reenviar o acesso de "${membro.nome}".`,
    )
  }

  function handleCadastrado(membro: MembroEquipe) {
    setCadastroAberto(false)
    setSucesso(`Cadastro de "${membro.nome}" concluído. O acesso foi enviado para ${membro.email ?? membro.login}.`)
  }

  function handleEditado(membro: MembroEquipe) {
    setEditando(null)
    setSucesso(`Os dados de "${membro.nome}" foram atualizados.`)
  }

  return (
    <MasterLayout titulo="Equipe" subtitulo="Quem trabalha na secretaria e no financeiro da sua escola.">
      {!carregando && !erro && (
        <StatCards rotulo="Resumo da equipe">
          <StatCard
            label="Secretaria"
            value={ativos('SECRETARIA')}
            descricao={plural(ativos('SECRETARIA'), 'Pessoa ativa', 'Pessoas ativas')}
          />
          <StatCard
            label="Financeiro"
            value={ativos('FINANCEIRO')}
            descricao={plural(ativos('FINANCEIRO'), 'Pessoa ativa', 'Pessoas ativas')}
          />
          <StatCard
            label="Aguardando primeiro acesso"
            value={aguardando}
            descricao={aguardando > 0 ? 'Ainda não definiram a senha' : 'Todos já entraram'}
            atencao={aguardando > 0}
          />
        </StatCards>
      )}

      <BarraFiltros
        acao={
          <Button
            variant="primary"
            icon="plus"
            onClick={() => {
              limparAvisos()
              setCadastroAberto(true)
            }}
          >
            Adicionar à equipe
          </Button>
        }
      >
        <CampoBusca
          rotulo="Buscar na equipe pelo nome ou e-mail"
          placeholder="Procurar pelo nome ou e-mail"
          valor={busca}
          onChange={setBusca}
        />
        <Opcoes<Filtro> rotulo="Filtrar por função" opcoes={FILTROS} valor={filtro} onChange={setFiltro} />
      </BarraFiltros>

      {sucesso && <Aviso tom="sucesso">{sucesso}</Aviso>}
      {erroAcao && <Aviso tom="erro">{erroAcao}</Aviso>}

      <Moldura ref={topo} aria-label="Pessoas da equipe">
        <Tabela larguraMinima={820}>
          <thead>
            <tr>
              <th scope="col">Pessoa</th>
              <th scope="col">Função</th>
              <th scope="col">Acesso</th>
              <th scope="col">Situação</th>
              <th scope="col" className={t.acoes}>
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {!carregando &&
              !erro &&
              paginacao.itensDaPagina.map((membro) => (
                <tr key={membro.id} className={membro.ativo ? undefined : t.inativa}>
                  <td className={t.principal}>
                    <span>{membro.nome}</span>
                    <span className={t.subtexto}>{membro.email ?? membro.login}</span>
                  </td>
                  <td data-rotulo="Função">{ROTULOS_PERFIL_EQUIPE[membro.perfil]}</td>
                  <td data-rotulo="Acesso">
                    {membro.aguardandoPrimeiroAcesso ? (
                      <Dica texto="Ainda não definiu a senha. O acesso vale por alguns dias; depois, reenvie pelo menu ⋯ da linha.">
                        <Badge tone="warning">Aguardando acesso</Badge>
                      </Dica>
                    ) : (
                      <span className={t.secundario}>Senha definida</span>
                    )}
                  </td>
                  <td data-rotulo="Situação">
                    {membro.ativo ? <Badge tone="success">Ativo</Badge> : <Badge tone="neutral">Inativo</Badge>}
                  </td>
                  <td className={t.acoes}>
                    <Button
                      size="sm"
                      icon="edit"
                      onClick={() => {
                        limparAvisos()
                        setEditando(membro)
                      }}
                    >
                      Editar
                    </Button>
                    <MenuBotao
                      somenteIcone
                      icon="more"
                      size="sm"
                      itens={maisAcoesDoMembro(membro, reenviar, alternar)}
                      // Enquanto reenvia, inativa ou reativa este membro, o menu dele espera.
                      disabled={ocupadoId === membro.id}
                    >
                      {`Mais ações para ${membro.nome}`}
                    </MenuBotao>
                  </td>
                </tr>
              ))}
          </tbody>
        </Tabela>

        {carregando && <Estado tipo="carregando">Carregando a equipe…</Estado>}
        {!carregando && erro && (
          <Estado tipo="erro" onTentarDeNovo={recarregar}>
            {erro}
          </Estado>
        )}
        {!carregando && !erro && visiveis.length === 0 && (
          <Estado tipo="vazio">
            {equipe.length === 0
              ? 'Ninguém na equipe ainda. Cadastre a secretaria e o financeiro para dividir o trabalho da escola.'
              : 'Ninguém encontrado para a busca.'}
          </Estado>
        )}
      </Moldura>
      {!carregando && !erro && <Paginacao paginacao={paginacao} rotulo="Páginas da equipe" />}

      {cadastroAberto && (
        <CadastroEquipeModal
          perfilInicial={filtro === 'FINANCEIRO' ? 'FINANCEIRO' : 'SECRETARIA'}
          onFechar={() => setCadastroAberto(false)}
          onSalvar={cadastrar}
          onSalvo={handleCadastrado}
        />
      )}

      {editando && (
        <CadastroEquipeModal
          key={editando.id}
          membroId={editando.id}
          onFechar={() => setEditando(null)}
          onSalvar={(dados) => atualizar(editando.id, semPerfil(dados))}
          onSalvo={handleEditado}
        />
      )}
    </MasterLayout>
  )
}
