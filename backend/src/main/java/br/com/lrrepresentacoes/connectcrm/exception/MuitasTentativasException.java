package br.com.lrrepresentacoes.connectcrm.exception;

/**
 * Limite de falhas de login atingido. O GlobalExceptionHandler responde 429 com o cabeçalho Retry-After.
 * A mensagem é a mesma para e-mail que existe e que não existe.
 */
public class MuitasTentativasException extends RuntimeException {

    private final long segundosParaTentarDeNovo;

    public MuitasTentativasException(long segundosParaTentarDeNovo) {
        super("Muitas tentativas de login. Tente novamente em alguns minutos.");
        this.segundosParaTentarDeNovo = segundosParaTentarDeNovo;
    }

    public long getSegundosParaTentarDeNovo() {
        return segundosParaTentarDeNovo;
    }
}
