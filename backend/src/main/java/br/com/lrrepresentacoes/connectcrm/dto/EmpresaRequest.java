package br.com.lrrepresentacoes.connectcrm.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Locale;

/**
 * Dados da empresa enviados no PUT /empresa. Como no ClienteRequest, o construtor normaliza os campos
 * ANTES da validação, então as regras valem para o valor que será gravado:
 * - CNPJ e telefone: a máscara é só visual, então tudo que não é dígito sai;
 * - textos: sem espaços nas pontas; opcional em branco vira null;
 * - UF: em maiúsculas.
 */
public record EmpresaRequest(
        @NotBlank(message = "O nome é obrigatório")
        @Size(max = 150, message = "O nome pode ter no máximo 150 caracteres")
        String nome,
        // Opcional; a empresa tem CNPJ (14 dígitos). O dígito verificador não é conferido, como no cliente.
        @Pattern(regexp = "\\d{14}", message = "O CNPJ deve ter 14 dígitos")
        String cnpj,
        // Opcional; mesmo padrão do cliente: 55 + DDD + número de 8 ou 9 dígitos (12 ou 13 dígitos).
        @Pattern(regexp = "55\\d{10,11}",
                message = "Informe o telefone com DDI 55, DDD e número (ex.: 55 62 99999-8888)")
        String telefone,
        @Email(message = "Informe um e-mail válido")
        @Size(max = 150, message = "O e-mail pode ter no máximo 150 caracteres")
        String email,
        @Size(max = 100, message = "A cidade pode ter no máximo 100 caracteres")
        String cidade,
        @Pattern(regexp = "[A-Z]{2}", message = "Informe a UF com 2 letras (ex.: GO)")
        String uf
) {
    public EmpresaRequest {
        nome = texto(nome);
        cnpj = soDigitos(cnpj);
        telefone = soDigitos(telefone);
        email = texto(email);
        cidade = texto(cidade);
        uf = uf == null ? null : texto(uf.toUpperCase(Locale.ROOT));
    }

    private static String texto(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }

    private static String soDigitos(String valor) {
        return valor == null ? null : texto(valor.replaceAll("\\D", ""));
    }
}
