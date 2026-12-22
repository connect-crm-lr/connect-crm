package br.com.lrrepresentacoes.connectcrm.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.EMAIL;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.comCabecalho;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.SENHA_CERTA;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.entrar;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.vindoDe;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Limite de falhas no POST /auth/login com a aplicação inteira (Spring Security, GlobalExceptionHandler e o
 * banco com o usuário da V2). Cada teste usa IPs próprios, porque a contagem fica em memória e é
 * compartilhada pelo contexto. Padrão: 5 falhas por IP + e-mail e 20 por IP em 15 minutos.
 */
@SpringBootTest
@AutoConfigureMockMvc
class LimiteLoginIntegracaoTest {

    private static final String MENSAGEM = "Muitas tentativas de login. Tente novamente em alguns minutos.";

    @Autowired
    private MockMvc mockMvc;

    private void errar(String ip, String email, int vezes) throws Exception {
        for (int i = 0; i < vezes; i++) {
            entrar(mockMvc, ip, email, "errada").andExpect(status().isUnauthorized());
        }
    }

    @Test
    void sextaTentativaErrada_responde429ComRetryAfterNoFormatoDeErroDaApi() throws Exception {
        errar("192.0.2.11", EMAIL, 5);

        MvcResult resultado = entrar(mockMvc, "192.0.2.11", EMAIL, "errada")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.erro").value("Too Many Requests"))
                .andExpect(jsonPath("$.mensagem").value(MENSAGEM))
                .andExpect(jsonPath("$.caminho").value("/auth/login"))
                .andExpect(jsonPath("$.campos").isEmpty())
                .andReturn();

        long retryAfter = Long.parseLong(resultado.getResponse().getHeader("Retry-After"));
        assertThat(retryAfter).isBetween(1L, 900L);
    }

    @Test
    void senhaCertaDuranteOBloqueio_tambemResponde429() throws Exception {
        errar("192.0.2.12", EMAIL, 5);

        entrar(mockMvc, "192.0.2.12", EMAIL, SENHA_CERTA)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.token").doesNotExist());
    }

    @Test
    void outroIp_continuaEntrando_mesmoComOEmailBloqueadoNoPrimeiro() throws Exception {
        errar("192.0.2.13", EMAIL, 5);
        entrar(mockMvc, "192.0.2.13", EMAIL, "errada").andExpect(status().isTooManyRequests());

        entrar(mockMvc, "192.0.2.14", EMAIL, "errada").andExpect(status().isUnauthorized());
        entrar(mockMvc, "192.0.2.14", EMAIL, SENHA_CERTA).andExpect(status().isOk());
    }

    // Ninguém tranca o usuário de fora: dezenas de falhas com o e-mail dele, de outros IPs, não o afetam.
    @Test
    void falhasComOEmailDoUsuarioVindasDeOutrosIps_naoOBloqueiam() throws Exception {
        for (int i = 1; i <= 12; i++) {
            errar("198.51.100." + i, EMAIL, 2);
        }

        entrar(mockMvc, "192.0.2.15", EMAIL, SENHA_CERTA).andExpect(status().isOk());
    }

    @Test
    void emailInexistente_recebeOMesmo429DoEmailQueExiste() throws Exception {
        errar("192.0.2.16", "ninguem@exemplo.com.br", 5);
        errar("192.0.2.17", EMAIL, 5);

        String semUsuario = entrar(mockMvc, "192.0.2.16", "ninguem@exemplo.com.br", "errada")
                .andExpect(status().isTooManyRequests()).andReturn().getResponse().getContentAsString();
        String comUsuario = entrar(mockMvc, "192.0.2.17", EMAIL, "errada")
                .andExpect(status().isTooManyRequests()).andReturn().getResponse().getContentAsString();

        assertThat(semUsuario).contains(MENSAGEM);
        assertThat(semUsuario.replaceAll("\"(dataHora)\":\"[^\"]*\"", "")).isEqualTo(
                comUsuario.replaceAll("\"(dataHora)\":\"[^\"]*\"", ""));
    }

    @Test
    void loginCerto_zeraAContagemDoIpEEmail() throws Exception {
        errar("192.0.2.18", EMAIL, 4);
        entrar(mockMvc, "192.0.2.18", EMAIL, SENHA_CERTA).andExpect(status().isOk());

        // Sem o zeramento, a 2ª falha já daria 429. Agora cabem mais 5 falhas.
        errar("192.0.2.18", EMAIL, 5);
        entrar(mockMvc, "192.0.2.18", EMAIL, "errada").andExpect(status().isTooManyRequests());
    }

    @Test
    void emailComMaiusculas_contaComoOMesmoEmail() throws Exception {
        errar("192.0.2.19", EMAIL.toUpperCase(), 3);
        errar("192.0.2.19", EMAIL, 2);

        entrar(mockMvc, "192.0.2.19", EMAIL, SENHA_CERTA).andExpect(status().isTooManyRequests());
    }

    @Test
    void limiteDoIp_somaOsEmaisEBloqueiaOIpTodo() throws Exception {
        for (int i = 1; i <= 20; i++) {
            errar("192.0.2.20", "pessoa" + i + "@exemplo.com.br", 1);
        }

        entrar(mockMvc, "192.0.2.20", "pessoa99@exemplo.com.br", "errada").andExpect(status().isTooManyRequests());
        entrar(mockMvc, "192.0.2.20", EMAIL, SENHA_CERTA).andExpect(status().isTooManyRequests());
        entrar(mockMvc, "192.0.2.21", EMAIL, SENHA_CERTA).andExpect(status().isOk());
    }

    // Sem cabeçalho configurado, todos são ignorados: mandar IPs diferentes no X-Forwarded-For não zera o limite.
    @Test
    void cabecalhosForjados_naoEscapamDoLimite() throws Exception {
        errar("192.0.2.22", EMAIL, 5);

        String[] cabecalhos = {"X-Forwarded-For", "X-Real-IP", "CF-Connecting-IP", "True-Client-IP", "Forwarded"};
        int n = 1;
        for (String cabecalho : cabecalhos) {
            String forjado = "203.0.113." + n++;
            entrar(mockMvc, comCabecalho(vindoDe("192.0.2.22"), cabecalho, forjado), EMAIL, "errada")
                    .andExpect(status().isTooManyRequests());
        }
        // Uma lista no estilo do proxy, com o IP forjado na frente, também não escapa.
        entrar(mockMvc, comCabecalho(vindoDe("192.0.2.22"), "X-Forwarded-For", "203.0.113.50, 203.0.113.51"),
                EMAIL, SENHA_CERTA).andExpect(status().isTooManyRequests());
    }
}
