package br.pucminas.eduka.backend.domain.comum;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Comparacao de textos em memoria sem diferenciar maiusculas nem acentos:
 * "cecilia" acha "Cecília". Usada nas buscas por nome (cifrado no banco, nao
 * da para buscar la) e para reconhecer cadastro repetido.
 */
public final class TextoComparavel {

    private TextoComparavel() {
    }

    /** Sem espacos nas pontas, sem acento e em minusculas; nulo e em branco viram nulo. */
    public static String de(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return Normalizer.normalize(texto.trim(), Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);
    }

    /** {@code termo} e parte de {@code texto}? Termo nulo ou em branco nao filtra: casa com tudo. */
    public static boolean contem(String texto, String termo) {
        String procurado = de(termo);
        if (procurado == null) {
            return true;
        }
        String alvo = de(texto);
        return alvo != null && alvo.contains(procurado);
    }
}
