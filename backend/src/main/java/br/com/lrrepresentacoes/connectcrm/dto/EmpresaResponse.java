package br.com.lrrepresentacoes.connectcrm.dto;

import br.com.lrrepresentacoes.connectcrm.model.Empresa;

import java.time.LocalDateTime;

/**
 * Empresa como a API devolve. Sem empresa cadastrada, todos os campos são null (ver {@link #vazia()}).
 * logoAtualizadaEm é null quando não há logo; a tela o usa para saber se há logo e para renovar a prévia.
 */
public record EmpresaResponse(
        String nome,
        String cnpj,
        String telefone,
        String email,
        String cidade,
        String uf,
        LocalDateTime logoAtualizadaEm
) {
    // Padrão Factory Method: único ponto de conversão da entidade Empresa para o DTO de resposta.
    public static EmpresaResponse de(Empresa empresa, LocalDateTime logoAtualizadaEm) {
        return new EmpresaResponse(empresa.getNome(), empresa.getCnpj(), empresa.getTelefone(),
                empresa.getEmail(), empresa.getCidade(), empresa.getUf(), logoAtualizadaEm);
    }

    // Padrão Factory Method: a resposta de quem ainda não cadastrou a empresa (a tela abre vazia).
    public static EmpresaResponse vazia() {
        return new EmpresaResponse(null, null, null, null, null, null, null);
    }
}
