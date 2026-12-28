import { useState } from 'react'
import { Colunas, Painel, PainelVazio } from '../../../../components/layout/Dashboard/Dashboard'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { Dados } from '../../../../components/ui/Dados/Dados'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { buscarMeusDados } from '../../../../services/pessoas/alunoService'
import { obterUsuarioLogado } from '../../../../services/acesso/authService'
import { listarMinhasTurmas } from '../../../../services/portal/portalAlunoService'
import { buscarMinhaCorrecaoAberta } from '../../../../services/pessoas/solicitacaoCorrecaoService'
import { ROTULOS_TURNO } from '../../../../types/academico/alocacao'
import type { Aluno, Endereco } from '../../../../types/pessoas/aluno'
import { ROTULOS_STATUS_MATRICULA } from '../../../../types/academico/matricula'
import type { TurmaDoAluno } from '../../../../types/portal/portalAluno'
import type { SolicitacaoCorrecao } from '../../../../types/pessoas/solicitacaoCorrecao'
import { formatarCnpjCpf, mascararCep, mascararTelefone } from '../../../../utils/formatters'
import { formatarData } from '../../../../utils/formatacao'
import { ModalCorrecaoDados } from '../../components/ModalCorrecaoDados/ModalCorrecaoDados'
import { TurmasDoAluno } from '../../components/TurmasDoAluno/TurmasDoAluno'
import { useDadosDoAluno } from '../../hooks/useDadosDoAluno'
import { AlunoLayout } from '../../layouts/AlunoLayout'
import styles from './MeusDados.module.css'

const SEM_DADO = '—'
const SEM_TURMAS: TurmaDoAluno[] = []

function enderecoEmTexto(endereco: Endereco | null): { rua: string; cidade: string } {
  if (!endereco) return { rua: SEM_DADO, cidade: SEM_DADO }
  const rua = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ')
  const linha1 = [rua, endereco.bairro].filter(Boolean).join(' · ')
  const cidade = [endereco.cidade, endereco.estado].filter(Boolean).join(' · ')
  const cep = endereco.cep ? `CEP ${mascararCep(endereco.cep)}` : ''
  return {
    rua: linha1 || SEM_DADO,
    cidade: [cidade, cep].filter(Boolean).join(' · ') || SEM_DADO,
  }
}

function buscarAlunoOuNulo(signal: AbortSignal): Promise<Aluno | null> {
  return buscarMeusDados(signal)
}

/**
 * Meus dados do ALUNO: o resumo com a turma atual no topo, os dados pessoais
 * com os responsáveis ao lado e, embaixo, todas as turmas. Tudo é só leitura;
 * a correção é pedida à secretaria (IU15).
 */
export function MeusDados() {
  const { dados: aluno, carregando, erro, recarregar } = useDadosDoAluno(buscarAlunoOuNulo, null)
  const {
    dados: turmas,
    carregando: carregandoTurmas,
    erro: erroTurmas,
    recarregar: recarregarTurmas,
  } = useDadosDoAluno(listarMinhasTurmas, SEM_TURMAS)
  // IU15: um pedido de correção aberto por vez; o enviado agora vale até a próxima leitura.
  const { dados: correcaoAberta } = useDadosDoAluno<SolicitacaoCorrecao | null>(buscarMinhaCorrecaoAberta, null)
  const [correcaoEnviada, setCorrecaoEnviada] = useState<SolicitacaoCorrecao | null>(null)
  const [pedindoCorrecao, setPedindoCorrecao] = useState(false)
  const pedido = correcaoEnviada ?? correcaoAberta

  // A turma do resumo é a que o aluno está cursando; sem ela, a mais recente.
  const turma = turmas.find((t) => t.situacaoMatricula === 'ATIVA') ?? turmas[0]
  const login = obterUsuarioLogado()?.login || aluno?.email || SEM_DADO

  return (
    <AlunoLayout titulo="Meus dados" subtitulo="Confira suas informações. Só a secretaria pode alterá-las.">
      {carregando && (
        <Estado tipo="carregando" className={styles.estado}>
          Carregando seus dados…
        </Estado>
      )}

      {!carregando && erro && (
        <Estado tipo="erro" className={styles.estado} onTentarDeNovo={recarregar}>
          {erro}
        </Estado>
      )}

      {!carregando && !erro && aluno && (
        <>
          <section className={styles.perfil} aria-label="Resumo do perfil">
            <div className={styles.identidade}>
              <div>
                <div className={styles.nomeLinha}>
                  <h2 className={styles.nome}>{aluno.nome}</h2>
                  {turma ? (
                    <Badge tone={turma.situacaoMatricula === 'ATIVA' ? 'success' : 'neutral'}>
                      {turma.situacaoMatricula === 'ATIVA'
                        ? 'Matrícula ativa'
                        : `Matrícula ${ROTULOS_STATUS_MATRICULA[turma.situacaoMatricula].toLowerCase()}`}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Sem turma</Badge>
                  )}
                </div>
                <p className={styles.matricula}>Matrícula {aluno.matricula}</p>
                <p className={styles.login}>
                  Login no Eduka: <strong>{login}</strong>
                </p>
              </div>
              {pedido ? (
                <p className={styles.pedido} role="status">
                  Pedido de correção enviado em {formatarData(pedido.criadoEm.slice(0, 10))}. Aguardando a secretaria.
                </p>
              ) : (
                <Button onClick={() => setPedindoCorrecao(true)}>Pedir correção de dados</Button>
              )}
            </div>

            {turma && (
              <Dados
                rotulo="Turma atual"
                colunas={4}
                itens={[
                  { rotulo: 'Turma', valor: turma.turmaNome },
                  { rotulo: 'Curso', valor: turma.cursoNome },
                  { rotulo: 'Período', valor: turma.periodoLetivoNome },
                  { rotulo: 'Turno', valor: ROTULOS_TURNO[turma.turno] },
                ]}
              />
            )}
          </section>

          <Colunas>
            <Painel titulo="Dados pessoais">
              <DadosPessoais aluno={aluno} />
            </Painel>

            <Painel titulo="Responsáveis">
              <Responsaveis aluno={aluno} />
              {/* Com um pedido em aberto, o botão dá lugar ao aviso do topo. */}
              {!pedido && (
                <p className={styles.aviso}>
                  Algum dado seu ou dos responsáveis mudou? Use “Pedir correção de dados” lá em cima.
                </p>
              )}
            </Painel>
          </Colunas>

          <TurmasDoAluno
            turmas={turmas}
            carregando={carregandoTurmas}
            erro={erroTurmas}
            onTentarNovamente={recarregarTurmas}
          />
        </>
      )}

      {pedindoCorrecao && (
        <ModalCorrecaoDados
          onFechar={() => setPedindoCorrecao(false)}
          onEnviado={(enviado) => {
            setCorrecaoEnviada(enviado)
            setPedindoCorrecao(false)
          }}
        />
      )}
    </AlunoLayout>
  )
}

function DadosPessoais({ aluno }: { aluno: Aluno }) {
  const endereco = enderecoEmTexto(aluno.endereco)
  return (
    <Dados
      className={styles.dados}
      itens={[
        { rotulo: 'Nome completo', valor: aluno.nome, largo: true },
        { rotulo: 'Gênero', valor: aluno.genero },
        { rotulo: 'Data de nascimento', valor: aluno.dataNascimento && formatarData(aluno.dataNascimento) },
        { rotulo: 'CPF', valor: aluno.cpf && formatarCnpjCpf(aluno.cpf) },
        { rotulo: 'E-mail', valor: aluno.email },
        { rotulo: 'Endereço', valor: endereco.rua },
        { rotulo: 'Cidade', valor: endereco.cidade },
      ]}
    />
  )
}

function Responsaveis({ aluno }: { aluno: Aluno }) {
  if (aluno.responsaveis.length === 0) return <PainelVazio>Nenhum responsável cadastrado.</PainelVazio>
  return (
    <ul className={styles.responsaveis}>
      {aluno.responsaveis.map((r) => (
        <li key={r.pessoaId}>
          <p>
            <strong>{r.nome}</strong>
            <span className={styles.parentesco}> · {r.parentesco ?? 'Parentesco não informado'}</span>
          </p>
          <Dados
            itens={[
              { rotulo: 'E-mail', valor: r.email },
              { rotulo: 'Telefone', valor: r.telefone && mascararTelefone(r.telefone) },
            ]}
          />
        </li>
      ))}
    </ul>
  )
}
