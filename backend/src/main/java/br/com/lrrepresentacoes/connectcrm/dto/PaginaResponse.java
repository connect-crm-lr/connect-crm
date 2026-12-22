package br.com.lrrepresentacoes.connectcrm.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Uma página de uma listagem. O Page do Spring não é exposto: o formato da API é este,
 * e não muda se a biblioteca mudar. "pagina" começa em 0.
 */
public record PaginaResponse<T>(
        List<T> itens,
        int pagina,
        int tamanho,
        long totalItens,
        int totalPaginas
) {
    // Padrão Factory Method: único ponto que monta a resposta a partir da página do banco.
    // "dados" é a página consultada (só os números dela interessam) e "itens", o conteúdo já convertido.
    public static <T> PaginaResponse<T> de(Page<?> dados, List<T> itens) {
        return new PaginaResponse<>(itens, dados.getNumber(), dados.getSize(),
                dados.getTotalElements(), dados.getTotalPages());
    }
}
