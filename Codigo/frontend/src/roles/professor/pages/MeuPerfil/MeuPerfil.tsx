import { Link, useNavigate } from 'react-router'
import { IndicadorAjuda } from '../../../../components/ajuda/IndicadorAjuda/IndicadorAjuda'
import { SecaoTurmas, TurmaComDisciplinas } from '../../../../components/academico/SecaoTurmas/SecaoTurmas'
import { Colunas, Painel } from '../../../../components/layout/Dashboard/Dashboard'
import { Badge } from '../../../../components/ui/Badge/Badge'
import { Button } from '../../../../components/ui/Button/Button'
import { Dados } from '../../../../components/ui/Dados/Dados'
import { Estado } from '../../../../components/ui/Estado/Estado'
import { useCarregamento } from '../../../../hooks/useCarregamento'
import { paths } from '../../../../routes/paths'
import { obterUsuarioLogado } from '../../../../services/acesso/authService'
import { useModulos } from '../../../../services/acesso/modulosSessao'
import { buscarMeuPerfil } from '../../../../services/portal/portalProfessorService'
import { descreverHorarios } from '../../../../types/academico/horario'
import { ROTULOS_TURNO } from '../../../../types/academico/alocacao'
import type { TurmaDoProfessor } from '../../../../types/academico/turmaProfessor'
import { ROTULOS_VINCULO, type Professor } from '../../../../types/pessoas/professor'
import { formatarCnpjCpf, mascararTelefone, plural } from '../../../../utils/formatters'
import { formatarData } from '../../../../utils/formatacao'
import { useMinhasTurmas } from '../../hooks/useMinhasTurmas'
import { ProfessorLayout } from '../../layouts/ProfessorLayout'
import styles from './MeuPerfil.module.css'

const SEM_DADO = '—'
const SEM_LOGIN_DE_PROFESSOR =
  'Seu login não está vinculado a um cadastro de professor. Fale com a secretaria da escola.'

/** Disciplinas diferentes que o professor leciona, somando todas as turmas. */
function contarDisciplinas(turmas: TurmaDoProfessor[]): number {
  return new Set(turmas.flatMap((t) => t.disciplinas.map((d) => d.id))).size
}

/** Aulas por semana: cada horário da grade é uma aula semanal. */
function contarAulas(turmas: TurmaDoProfessor[]): number {
  return turmas.reduce((soma, t) => soma + t.disciplinas.reduce((s, d) => s + d.horarios.length, 0), 0)
}

/**
 * Meu perfil do professor: o resumo com os números das turmas no topo, os
 * dados pessoais e profissionais lado a lado e, embaixo, as turmas com o
 * horário de cada disciplina e atalhos para Avaliações e Chamada. Tudo é só
 * leitura; quem corrige é a secretaria. Professor e escola saem do token
 * (GET /portal/professor/me).
 */
export function MeuPerfil() {
  const navigate = useNavigate()
  const { dados: professor, carregando, erro, recarregar } = useCarregamento<Professor | null>(
    buscarMeuPerfil,
    null,
    SEM_LOGIN_DE_PROFESSOR,
  )
  const {
    turmas,
    carregando: carregandoTurmas,
    erro: erroTurmas,
    recarregar: recarregarTurmas,
  } = useMinhasTurmas()
  const login = obterUsuarioLogado()?.login || professor?.email || SEM_DADO
  // As turmas em andamento primeiro; as encerradas ficam no fim, na ordem do backend.
  const turmasOrdenadas = [...turmas].sort((a, b) => Number(b.ativa) - Number(a.ativa))
  const ativas = turmas.filter((t) => t.ativa)

  // O resumo conta só o que está em andamento. Enquanto as turmas carregam
  // (ou se falharem), os números ficam em aberto.
  function numeroDasTurmas(calcular: (t: TurmaDoProfessor[]) => number): string {
    if (carregandoTurmas) return '…'
    if (erroTurmas) return SEM_DADO
    return String(calcular(ativas))
  }

  return (
    <ProfessorLayout titulo="Meu perfil" subtitulo="Confira seus dados. Só a secretaria pode alterá-los.">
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

      {!carregando && !erro && professor && (
        <>
          <section className={styles.perfil} aria-label="Resumo do perfil">
            <div className={styles.identidade}>
              <div>
                <div className={styles.nomeLinha}>
                  <h2 className={styles.nome}>{professor.nome}</h2>
                  {professor.ativo ? <Badge tone="success">Ativo</Badge> : <Badge tone="neutral">Inativo</Badge>}
                </div>
                <p className={styles.papel}>
                  Professor{professor.vinculo ? ` · ${ROTULOS_VINCULO[professor.vinculo]}` : ''}
                </p>
                <p className={styles.login}>
                  Login no Eduka: <strong>{login}</strong>
                </p>
              </div>
              <Button onClick={() => navigate(paths.professor.turmas)}>Ver minhas turmas</Button>
            </div>

            <Dados
              rotulo="Resumo das turmas"
              colunas={4}
              itens={[
                { rotulo: 'Turmas ativas', valor: numeroDasTurmas((t) => t.length) },
                { rotulo: 'Disciplinas', valor: numeroDasTurmas(contarDisciplinas) },
                { rotulo: 'Aulas por semana', valor: numeroDasTurmas(contarAulas) },
                { rotulo: 'Admissão', valor: professor.dataAdmissao && formatarData(professor.dataAdmissao) },
              ]}
            />
          </section>

          <Colunas>
            <Painel titulo="Dados pessoais">
              <Dados
                className={styles.dados}
                itens={[
                  { rotulo: 'Nome completo', valor: professor.nome, largo: true },
                  { rotulo: 'CPF', valor: professor.cpf && formatarCnpjCpf(professor.cpf) },
                  { rotulo: 'Telefone', valor: professor.telefone && mascararTelefone(professor.telefone) },
                  { rotulo: 'E-mail', valor: professor.email, largo: true },
                ]}
              />
            </Painel>

            <Painel titulo="Dados profissionais">
              <Dados
                className={styles.dados}
                itens={[
                  { rotulo: 'Formação', valor: professor.formacao, largo: true },
                  { rotulo: 'Vínculo', valor: professor.vinculo ? ROTULOS_VINCULO[professor.vinculo] : 'Não informado' },
                  { rotulo: 'Situação', valor: professor.ativo ? 'Ativo' : 'Inativo' },
                  {
                    rotulo: 'Data de admissão',
                    valor: professor.dataAdmissao && formatarData(professor.dataAdmissao),
                    largo: true,
                  },
                ]}
              />
            </Painel>
          </Colunas>

          <IndicadorAjuda>Algum dado seu está errado? Veja como falar com a secretaria</IndicadorAjuda>

          <TurmasDoProfessor
            turmas={turmasOrdenadas}
            carregando={carregandoTurmas}
            erro={erroTurmas}
            onTentarNovamente={recarregarTurmas}
          />
        </>
      )}
    </ProfessorLayout>
  )
}

function TurmasDoProfessor({
  turmas,
  carregando,
  erro,
  onTentarNovamente,
}: {
  turmas: TurmaDoProfessor[]
  carregando: boolean
  erro: string | null
  onTentarNovamente: () => void
}) {
  const temModulo = useModulos()
  const comChamada = temModulo('CONTROLE_FREQUENCIA')
  const total = turmas.length
  const ativas = turmas.filter((t) => t.ativa).length
  const contagem =
    ativas === total
      ? `${total} ${plural(total, 'turma', 'turmas')}`
      : `${ativas} ${plural(ativas, 'turma ativa', 'turmas ativas')} e ${total - ativas} ${plural(total - ativas, 'encerrada', 'encerradas')}`

  return (
    <SecaoTurmas
      titulo="Minhas turmas"
      resumo={`${contagem}. Cada disciplina tem atalhos para as avaliações${comChamada ? ' e a chamada' : ''}.`}
      carregando={carregando}
      erro={erro}
      onTentarNovamente={onTentarNovamente}
      textoCarregando="Carregando suas turmas…"
      vazio="Você ainda não está alocado em nenhuma turma. A secretaria faz a alocação."
      itens={turmas.map((t) => {
        const aulas = t.disciplinas.reduce((s, d) => s + d.horarios.length, 0)
        const qtd = t.disciplinas.length
        return {
          chave: t.id,
          conteudo: (
            <TurmaComDisciplinas
              nome={t.nome}
              codigo={t.codigo}
              situacao={t.ativa ? <Badge tone="success">Ativa</Badge> : <Badge tone="neutral">Encerrada</Badge>}
              etiquetas={[t.cursoNome, `Período ${t.periodoLetivoNome}`, ROTULOS_TURNO[t.turno]]}
              resumo={`${qtd} ${plural(qtd, 'disciplina sua', 'disciplinas suas')} · ${aulas} ${plural(aulas, 'aula', 'aulas')} por semana`}
              semDisciplinas="Você ainda não tem disciplina nesta turma."
              disciplinas={t.disciplinas.map((d) => {
                const query = new URLSearchParams({ turma: String(t.id), disciplina: String(d.id) }).toString()
                return {
                  id: d.id,
                  nome: d.nome,
                  codigo: d.codigo,
                  detalhe: (
                    <>
                      {descreverHorarios(d.horarios) ?? 'Horário a definir'}{' '}
                      <span className={styles.semQuebra}>· {d.cargaHoraria} h</span>
                    </>
                  ),
                  acoes: (
                    <>
                      <Link className={styles.atalho} to={`${paths.professor.avaliacoes}?${query}`}>
                        Avaliações
                      </Link>
                      {comChamada && (
                        <Link className={styles.atalho} to={`${paths.professor.chamada}?${query}`}>
                          Chamada
                        </Link>
                      )}
                    </>
                  ),
                }
              })}
            />
          ),
        }
      })}
    />
  )
}
