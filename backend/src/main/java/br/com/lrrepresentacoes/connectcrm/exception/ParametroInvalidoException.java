package br.com.lrrepresentacoes.connectcrm.exception;

/** Parâmetro da URL fora do aceito (ex.: página negativa). Vira 400. */
public class ParametroInvalidoException extends RuntimeException {

    public ParametroInvalidoException(String mensagem) {
        super(mensagem);
    }
}
