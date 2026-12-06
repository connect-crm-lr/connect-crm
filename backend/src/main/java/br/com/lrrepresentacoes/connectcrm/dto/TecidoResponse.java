package br.com.lrrepresentacoes.connectcrm.dto;

import br.com.lrrepresentacoes.connectcrm.model.Tecido;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TecidoResponse(
        Long id,
        String nome,
        String composicao,
        Integer gramatura,
        BigDecimal largura,
        BigDecimal precoMetro,
        String fotoUrl,
        LocalDateTime fotoAtualizadaEm,
        boolean ativo
) {

    // Padrão Factory Method: único ponto de conversão da entidade Tecido para o DTO de resposta.
    // fotoAtualizadaEm é null quando o tecido não tem foto enviada; o front a usa na URL (?v=) da foto.
    public static TecidoResponse de(Tecido tecido, LocalDateTime fotoAtualizadaEm) {
        return new TecidoResponse(
                tecido.getId(),
                tecido.getNome(),
                tecido.getComposicao(),
                tecido.getGramatura(),
                tecido.getLargura(),
                tecido.getPrecoMetro(),
                tecido.getFotoUrl(),
                fotoAtualizadaEm,
                tecido.isAtivo());
    }
}
