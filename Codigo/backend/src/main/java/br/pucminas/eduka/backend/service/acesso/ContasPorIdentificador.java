package br.pucminas.eduka.backend.service.acesso;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.pucminas.eduka.backend.domain.acesso.Usuario;
import br.pucminas.eduka.backend.repository.acesso.UsuarioRepository;

/**
 * Contas a que o texto digitado em "E-mail ou matricula" pode se referir.
 *
 * <p>
 * O login e unico no sistema, mas o numero de matricula so e unico dentro da
 * escola, e quem esta entrando ainda nao disse qual e a dela. Por isso o
 * resultado e uma lista: quem chama precisa de outra prova (a senha) para
 * ficar com uma conta, ou recusar quando ha mais de uma. Nunca escolha a
 * primeira.
 * </p>
 */
final class ContasPorIdentificador {

    private ContasPorIdentificador() {
    }

    /** Com {@code @} e e-mail, que so pode ser login; sem ele, pode ser matricula. */
    static boolean podeSerMatricula(String identificador) {
        return !identificador.contains("@");
    }

    /** Inclui as inativas e as de escola suspensa: quem chama decide o que fazer com elas. */
    static List<Usuario> buscar(UsuarioRepository usuarioRepository, String identificador) {
        String normalizado = UsuarioService.normalizarLogin(identificador);
        Map<UUID, Usuario> contas = new LinkedHashMap<>();
        usuarioRepository.findByLogin(normalizado).ifPresent(usuario -> contas.put(usuario.getId(), usuario));
        if (podeSerMatricula(normalizado)) {
            usuarioRepository.findAllByMatriculaDoAluno(normalizado)
                    .forEach(usuario -> contas.put(usuario.getId(), usuario));
        }
        return List.copyOf(contas.values());
    }
}
