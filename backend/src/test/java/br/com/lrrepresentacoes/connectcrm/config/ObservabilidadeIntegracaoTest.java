package br.com.lrrepresentacoes.connectcrm.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Teste de integração da observabilidade: endpoints do Actuator (com e sem token)
 * e o cabeçalho X-Request-Id. Sobe a aplicação inteira, com o banco do Docker.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ObservabilidadeIntegracaoTest {

    // Senha só de desenvolvimento do usuário inicial (V2). Não é a senha real.
    private static final String LOGIN_V2 =
            "{\"email\": \"revendedor@lrrepresentacoes.com.br\", \"senha\": \"Trocar@123\"}";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void health_semToken_responde200SoComOStatus() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                // "groups" é o Actuator avisando que existe o grupo liveness; nenhum componente aparece sem token.
                .andExpect(content().json("{\"groups\":[\"liveness\"],\"status\":\"UP\"}", JsonCompareMode.STRICT));
    }

    @Test
    void liveness_semToken_responde200SoComOStatus() throws Exception {
        mockMvc.perform(get("/actuator/health/liveness"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"status\":\"UP\"}", JsonCompareMode.STRICT));
    }

    @Test
    void liveness_naoConsultaOBanco_mesmoParaUsuarioLogado() throws Exception {
        // O grupo liveness só tem o indicador "ping": sem db, para não acordar o Neon.
        mockMvc.perform(get("/actuator/health/liveness").header("Authorization", "Bearer " + token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.ping.status").value("UP"))
                .andExpect(jsonPath("$.components.db").doesNotExist())
                .andExpect(jsonPath("$.components.diskSpace").doesNotExist());
    }

    @Test
    void liveness_liberadoSoParaGet_postSemTokenResponde401() throws Exception {
        mockMvc.perform(post("/actuator/health/liveness"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void healthDeOutroGrupo_semToken_continuaExigindoToken() throws Exception {
        mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void health_comToken_mostraOBancoEODisco() throws Exception {
        mockMvc.perform(get("/actuator/health").header("Authorization", "Bearer " + token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.db.status").value("UP"))
                .andExpect(jsonPath("$.components.diskSpace.status").value("UP"));
    }

    @Test
    void metricsPrometheusEInfo_semToken_respondem401() throws Exception {
        // Padrão Iterator: o for-each percorre as rotas que exigem token.
        for (String rota : List.of("/actuator/metrics", "/actuator/prometheus", "/actuator/info")) {
            mockMvc.perform(get(rota))
                    .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void health_liberadoSoParaGet_postSemTokenResponde401() throws Exception {
        mockMvc.perform(post("/actuator/health"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void prometheus_comToken_expoeAsMetricasHttp() throws Exception {
        String token = token();
        // A métrica HTTP só existe depois que alguma requisição foi atendida.
        mockMvc.perform(get("/tags").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/actuator/prometheus").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("http_server_requests_seconds")));
    }

    @Test
    void endpointForaDaLista_naoEExposto() throws Exception {
        mockMvc.perform(get("/actuator/env").header("Authorization", "Bearer " + token()))
                .andExpect(status().isNotFound());
    }

    @Test
    void resposta_semIdNaRequisicao_trazUmIdGerado() throws Exception {
        String id = mockMvc.perform(get("/actuator/health"))
                .andReturn().getResponse().getHeader("X-Request-Id");

        assertThat(id).isNotBlank();
    }

    @Test
    void resposta_comIdNaRequisicao_devolveOMesmoId() throws Exception {
        mockMvc.perform(get("/actuator/health").header("X-Request-Id", "teste-abc-123"))
                .andExpect(header().string("X-Request-Id", "teste-abc-123"));
    }

    @Test
    void resposta401_tambemTrazOId() throws Exception {
        mockMvc.perform(get("/tags").header("X-Request-Id", "sem-token-1"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("X-Request-Id", "sem-token-1"));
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
}
