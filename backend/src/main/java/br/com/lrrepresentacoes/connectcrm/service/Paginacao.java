package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.exception.ParametroInvalidoException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

// Validação de page e size, igual para todas as listagens paginadas.
final class Paginacao {

    // Teto de itens por página: impede que uma chamada peça a base inteira de uma vez.
    static final int TAMANHO_MAXIMO = 100;

    private Paginacao() {
    }

    // Padrão Factory Method: só entrega um Pageable com os parâmetros já conferidos.
    static Pageable de(int page, int size) {
        // O banco recebe o deslocamento (page x size) como int: acima disso a consulta falharia.
        if (page < 0 || (long) page * size > Integer.MAX_VALUE) {
            throw new ParametroInvalidoException("Valor inválido para o parâmetro 'page': use 0 ou mais");
        }
        if (size < 1 || size > TAMANHO_MAXIMO) {
            throw new ParametroInvalidoException(
                    "Valor inválido para o parâmetro 'size': use um número de 1 a " + TAMANHO_MAXIMO);
        }
        return PageRequest.of(page, size);
    }
}
