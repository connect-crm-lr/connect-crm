package br.com.lrrepresentacoes.connectcrm.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/** Normalização e validação dos dados da empresa: mesmo padrão do cliente para telefone, e CNPJ de 14 dígitos. */
class EmpresaRequestTest {

    private static jakarta.validation.ValidatorFactory fabrica;
    private static Validator validator;

    @BeforeAll
    static void criarValidator() {
        fabrica = Validation.buildDefaultValidatorFactory();
        validator = fabrica.getValidator();
    }

    @AfterAll
    static void fecharValidator() {
        fabrica.close();
    }

    private static Set<String> camposInvalidos(EmpresaRequest request) {
        Set<ConstraintViolation<EmpresaRequest>> erros = validator.validate(request);
        return erros.stream().map(e -> e.getPropertyPath().toString()).collect(Collectors.toSet());
    }

    @Test
    void soONomeEObrigatorio_osOutrosCamposPodemVirNulos() {
        assertThat(camposInvalidos(new EmpresaRequest("Empresa Exemplo", null, null, null, null, null))).isEmpty();
    }

    @Test
    void nomeEmBrancoOuNulo_eInvalido() {
        assertThat(camposInvalidos(new EmpresaRequest("   ", null, null, null, null, null))).containsExactly("nome");
        assertThat(camposInvalidos(new EmpresaRequest(null, null, null, null, null, null))).containsExactly("nome");
    }

    @Test
    void cnpjETelefone_perdemAMascaraEUfVaiParaMaiusculas() {
        EmpresaRequest request = new EmpresaRequest("  Empresa Exemplo  ", "12.345.678/0001-99",
                "+55 (62) 99999-8888", "  contato@exemplo.com.br ", "  Goiânia ", "go");

        assertThat(request.nome()).isEqualTo("Empresa Exemplo");
        assertThat(request.cnpj()).isEqualTo("12345678000199");
        assertThat(request.telefone()).isEqualTo("5562999998888");
        assertThat(request.email()).isEqualTo("contato@exemplo.com.br");
        assertThat(request.cidade()).isEqualTo("Goiânia");
        assertThat(request.uf()).isEqualTo("GO");
        assertThat(camposInvalidos(request)).isEmpty();
    }

    @Test
    void opcionalEmBranco_viraNulo() {
        EmpresaRequest request = new EmpresaRequest("Empresa Exemplo", "  ", "", " ", "", " ");

        assertThat(request.cnpj()).isNull();
        assertThat(request.telefone()).isNull();
        assertThat(request.email()).isNull();
        assertThat(request.cidade()).isNull();
        assertThat(request.uf()).isNull();
        assertThat(camposInvalidos(request)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"123", "1234567890123", "123456789012345", "12345678901"})
    void cnpjComTamanhoErrado_eInvalido(String cnpj) {
        assertThat(camposInvalidos(new EmpresaRequest("Empresa Exemplo", cnpj, null, null, null, null)))
                .containsExactly("cnpj");
    }

    @ParameterizedTest
    @ValueSource(strings = {"62999998888", "5562", "556299998888777", "4462999998888"})
    void telefoneForaDoPadraoDoCliente_eInvalido(String telefone) {
        assertThat(camposInvalidos(new EmpresaRequest("Empresa Exemplo", null, telefone, null, null, null)))
                .containsExactly("telefone");
    }

    @Test
    void telefoneFixoETelefoneCelular_saoValidos() {
        assertThat(camposInvalidos(new EmpresaRequest("E", null, "556233334444", null, null, null))).isEmpty();
        assertThat(camposInvalidos(new EmpresaRequest("E", null, "5562999998888", null, null, null))).isEmpty();
    }

    @Test
    void emailUfETamanhos_saoValidados() {
        assertThat(camposInvalidos(new EmpresaRequest("E", null, null, "sem-arroba", null, "GOI")))
                .containsExactlyInAnyOrder("email", "uf");
        assertThat(camposInvalidos(new EmpresaRequest("E".repeat(151), null, null, null, "c".repeat(101), null)))
                .containsExactlyInAnyOrder("nome", "cidade");
    }
}
