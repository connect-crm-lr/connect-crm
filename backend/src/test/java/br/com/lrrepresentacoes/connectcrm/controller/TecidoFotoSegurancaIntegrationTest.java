package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.model.Tecido;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Fluxo completo da foto do tecido com o Spring Security e o PostgreSQL reais: só o GET é público,
 * enviar e remover exigem token. A transação do teste é desfeita no fim, então o banco não muda.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TecidoFotoSegurancaIntegrationTest {

    // Senha só de desenvolvimento do usuário inicial (V2). Não é a senha real.
    private static final String LOGIN_V2 =
            "{\"email\": \"revendedor@lrrepresentacoes.com.br\", \"senha\": \"Trocar@123\"}";

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 'J', 'F', 'I', 'F'};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TecidoRepository tecidoRepository;

    private Tecido tecido;
    private String token;

    @BeforeEach
    void preparar() throws Exception {
        tecido = tecidoRepository.saveAndFlush(new Tecido("IT Segurança Foto", null, null, null,
                new BigDecimal("30.00"), null));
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

    private String url() {
        return "/tecidos/" + tecido.getId() + "/foto";
    }

    private static MockMultipartFile arquivo(String tipo, byte[] bytes) {
        return new MockMultipartFile("arquivo", "foto", tipo, bytes);
    }

    @Test
    void enviarFoto_semToken_responde401() throws Exception {
        mockMvc.perform(multipart(url()).file(arquivo("image/jpeg", JPEG)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void removerFoto_semToken_responde401() throws Exception {
        mockMvc.perform(delete(url()))
                .andExpect(status().isUnauthorized());
    }

    // O <img> do navegador não manda token: o GET da foto é público. Sem foto, o erro é 404, e não 401.
    @Test
    void buscarFoto_semTokenESemFoto_responde404ENaoPedeLogin() throws Exception {
        mockMvc.perform(get(url()))
                .andExpect(status().isNotFound());
    }

    @Test
    void outrasRotasDoTecido_continuamExigindoToken() throws Exception {
        mockMvc.perform(get("/tecidos/" + tecido.getId())).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/tecidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void fluxoCompleto_enviarLerSemTokenSubstituirListarERemover() throws Exception {
        // Envio com token: devolve o tecido com a data da foto.
        mockMvc.perform(multipart(url()).file(arquivo("image/jpeg", JPEG))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(tecido.getId()))
                .andExpect(jsonPath("$.fotoAtualizadaEm").isNotEmpty());

        // Leitura sem token: bytes, tipo e cache.
        mockMvc.perform(get(url()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("Cache-Control", "public, max-age=86400"))
                .andExpect(content().bytes(JPEG));

        // Troca por um PNG: a foto antiga some.
        mockMvc.perform(multipart(url()).file(arquivo("image/png", PNG))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get(url()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG));

        // A listagem e a busca por id trazem a data, sem os bytes.
        mockMvc.perform(get("/tecidos/" + tecido.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoAtualizadaEm").isNotEmpty());
        mockMvc.perform(get("/tecidos").param("busca", "IT Segurança Foto")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fotoAtualizadaEm").isNotEmpty());

        // Remoção: 204 e a foto deixa de existir.
        mockMvc.perform(delete(url()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(url())).andExpect(status().isNotFound());
        mockMvc.perform(get("/tecidos/" + tecido.getId()).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.fotoAtualizadaEm").doesNotExist());
    }

    @Test
    void tecidoSemFoto_trazFotoAtualizadaEmNula() throws Exception {
        mockMvc.perform(get("/tecidos/" + tecido.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoAtualizadaEm").value((Object) null));
    }

    @Test
    void enviarFoto_arquivoQueNaoEImagem_responde422() throws Exception {
        // Mesmo dizendo que é image/jpeg, o conteúdo é HTML: o tipo vem dos bytes.
        mockMvc.perform(multipart(url()).file(arquivo("image/jpeg", "<html></html>".getBytes()))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("Formato de foto não aceito: envie uma imagem JPEG, PNG ou WebP"));
    }

    @Test
    void enviarFoto_acimaDe2MB_responde422() throws Exception {
        byte[] grande = new byte[2 * 1024 * 1024 + 1];
        System.arraycopy(JPEG, 0, grande, 0, JPEG.length);

        mockMvc.perform(multipart(url()).file(arquivo("image/jpeg", grande))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("A foto pode ter no máximo 2 MB"));
    }

    @Test
    void enviarFoto_tecidoDesativado_responde422() throws Exception {
        tecido.desativar();
        tecidoRepository.saveAndFlush(tecido);

        mockMvc.perform(multipart(url()).file(arquivo("image/jpeg", JPEG))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("O tecido está desativado: reative-o antes de enviar a foto"));
    }

    @Test
    void enviarFoto_tecidoInexistente_responde404() throws Exception {
        mockMvc.perform(multipart("/tecidos/-1/foto").file(arquivo("image/jpeg", JPEG))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }
}
