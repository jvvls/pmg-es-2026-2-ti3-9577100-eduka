package br.pucminas.eduka.backend.exception.comum;

/**
 * Cadastro ou edicao recusada porque a escola ja tem um registro igual (ex.:
 * curso com o mesmo codigo). A mensagem diz o que se repetiu.
 */
public class RegistroDuplicadoException extends RuntimeException {

    public RegistroDuplicadoException(String mensagem) {
        super(mensagem);
    }
}
