package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.testsupport.ImagensDeTeste;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Fluxo completo da empresa e da logo com o Spring Security e o PostgreSQL reais: todas as rotas exigem token
 * (inclusive o GET da logo). A transação do teste é desfeita no fim, então o banco não muda.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EmpresaSegurancaIntegrationTest {

    // Senha só de desenvolvimento do usuário inicial (V2). Não é a senha real.
    private static final String LOGIN_V2 =
            "{\"email\": \"revendedor@lrrepresentacoes.com.br\", \"senha\": \"Trocar@123\"}";

    private static final String DADOS = """
            {"nome": "Empresa Exemplo Ltda", "cnpj": "12.345.678/0001-99", "telefone": "+55 (62) 99999-8888",
             "email": "contato@exemplo.com.br", "cidade": "Goiânia", "uf": "go"}""";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private String token;

    @BeforeEach
    void preparar() throws Exception {
        jdbcTemplate.update("DELETE FROM empresa"); // ponto de partida sem empresa; desfeito no fim do teste
        token = token();
    }

    private String token() throws Exception {
        String corpo = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(LOGIN_V2))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Matcher m = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"").matcher(corpo);
        assertThat(m.find()).isTrue();
        return m.group(1);
    }

    private String autorizacao() {
        return "Bearer " + token;
    }

    private static MockMultipartFile arquivo(String tipo, byte[] bytes) {
        return new MockMultipartFile("arquivo", "logo", tipo, bytes);
    }

    private void cadastrarEmpresa() throws Exception {
        mockMvc.perform(put("/empresa").header("Authorization", autorizacao())
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS))
                .andExpect(status().isOk());
    }

    @Test
    void todasAsRotas_semToken_respondem401() throws Exception {
        mockMvc.perform(get("/empresa")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/empresa").contentType(MediaType.APPLICATION_JSON).content(DADOS))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/png", ImagensDeTeste.png(10, 10))))
                .andExpect(status().isUnauthorized());
        // Diferente da foto do tecido, o GET da logo não é público.
        mockMvc.perform(get("/empresa/logo")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/empresa/logo")).andExpect(status().isUnauthorized());
    }

    // Critério de aceite: sem empresa cadastrada, GET /empresa responde de forma previsível.
    @Test
    void getEmpresa_semEmpresa_responde200ComTudoNulo() throws Exception {
        mockMvc.perform(get("/empresa").header("Authorization", autorizacao()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value((Object) null))
                .andExpect(jsonPath("$.logoAtualizadaEm").value((Object) null));
        mockMvc.perform(get("/empresa/logo").header("Authorization", autorizacao()))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/empresa/logo").header("Authorization", autorizacao()))
                .andExpect(status().isNoContent());
    }

    @Test
    void fluxoCompleto_cadastrarEnviarLerSubstituirEnviarTransparenteEremover() throws Exception {
        // PUT cria (a máscara sai e a UF vai para maiúsculas).
        mockMvc.perform(put("/empresa").header("Authorization", autorizacao())
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Empresa Exemplo Ltda"))
                .andExpect(jsonPath("$.cnpj").value("12345678000199"))
                .andExpect(jsonPath("$.telefone").value("5562999998888"))
                .andExpect(jsonPath("$.uf").value("GO"))
                .andExpect(jsonPath("$.logoAtualizadaEm").value((Object) null));

        // Logo JPEG.
        byte[] jpeg = ImagensDeTeste.jpeg(300, 120);
        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/jpeg", jpeg))
                        .header("Authorization", autorizacao()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Empresa Exemplo Ltda"))
                .andExpect(jsonPath("$.logoAtualizadaEm").isNotEmpty());
        mockMvc.perform(get("/empresa/logo").header("Authorization", autorizacao()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("Cache-Control", "private, no-cache"))
                .andExpect(content().bytes(jpeg));

        // Troca por um PNG transparente: os bytes voltam idênticos (sem reprocessar).
        byte[] png = ImagensDeTeste.pngTransparente(200, 100);
        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/png", png))
                        .header("Authorization", autorizacao()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/empresa/logo").header("Authorization", autorizacao()))
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(png));

        // GET /empresa traz a data da logo; salvar de novo os dados não perde a logo.
        mockMvc.perform(get("/empresa").header("Authorization", autorizacao()))
                .andExpect(jsonPath("$.logoAtualizadaEm").isNotEmpty());
        mockMvc.perform(put("/empresa").header("Authorization", autorizacao())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\": \"Nome Novo\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Nome Novo"))
                .andExpect(jsonPath("$.cnpj").value((Object) null))
                .andExpect(jsonPath("$.logoAtualizadaEm").isNotEmpty());
        Integer empresas = jdbcTemplate.queryForObject("SELECT count(*) FROM empresa", Integer.class);
        assertThat(empresas).isEqualTo(1);

        // Remoção: 204, a logo some e os dados ficam.
        mockMvc.perform(delete("/empresa/logo").header("Authorization", autorizacao()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/empresa/logo").header("Authorization", autorizacao()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").value("A empresa não tem logo"));
        mockMvc.perform(get("/empresa").header("Authorization", autorizacao()))
                .andExpect(jsonPath("$.nome").value("Nome Novo"))
                .andExpect(jsonPath("$.logoAtualizadaEm").value((Object) null));
    }

    @Test
    void putEmpresa_dadosInvalidos_responde400ComUmaMensagemPorCampo() throws Exception {
        mockMvc.perform(put("/empresa").header("Authorization", autorizacao())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\": \"\", \"cnpj\": \"123\", \"telefone\": \"62999998888\", \"uf\": \"GOI\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.length()").value(4));
        Integer empresas = jdbcTemplate.queryForObject("SELECT count(*) FROM empresa", Integer.class);
        assertThat(empresas).isZero();
    }

    @Test
    void enviarLogo_semEmpresaCadastrada_responde422() throws Exception {
        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/png", ImagensDeTeste.png(10, 10)))
                        .header("Authorization", autorizacao()))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("Cadastre os dados da empresa antes de enviar a logo"));
    }

    @Test
    void enviarLogo_arquivoQueNaoEPngNemJpeg_responde422() throws Exception {
        cadastrarEmpresa();

        // Mesmo dizendo que é image/jpeg, o conteúdo é um GIF: o tipo vem dos bytes.
        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/jpeg", "GIF89a....".getBytes()))
                        .header("Authorization", autorizacao()))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("Formato de logo não aceito: envie uma imagem PNG ou JPEG"));
    }

    @Test
    void enviarLogo_acimaDe1MB_responde422() throws Exception {
        cadastrarEmpresa();
        byte[] grande = ImagensDeTeste.comTamanho(ImagensDeTeste.png(100, 100), 1024 * 1024 + 1);

        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/png", grande))
                        .header("Authorization", autorizacao()))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("A logo pode ter no máximo 1 MB"));
    }

    // Acima do limite do multipart (2 MB) quem recusa é o servidor, e a mensagem continua sendo a da logo.
    @Test
    void enviarLogo_acimaDe2MB_responde422ComOLimiteDaLogo() throws Exception {
        cadastrarEmpresa();
        byte[] enorme = ImagensDeTeste.comTamanho(ImagensDeTeste.png(100, 100), 2 * 1024 * 1024 + 1);

        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/png", enorme))
                        .header("Authorization", autorizacao()))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("A logo pode ter no máximo 1 MB"));
    }

    @Test
    void enviarLogo_acimaDe2000Pixels_responde422() throws Exception {
        cadastrarEmpresa();

        mockMvc.perform(multipart("/empresa/logo").file(arquivo("image/png", ImagensDeTeste.png(2001, 50)))
                        .header("Authorization", autorizacao()))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value(
                        "A logo pode ter no máximo 2000 x 2000 pixels (a sua tem 2001 x 50)"));
    }
}
