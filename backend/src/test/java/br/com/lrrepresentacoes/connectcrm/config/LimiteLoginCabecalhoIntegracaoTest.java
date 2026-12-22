package br.com.lrrepresentacoes.connectcrm.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.EMAIL;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.comCabecalho;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.SENHA_CERTA;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.entrar;
import static br.com.lrrepresentacoes.connectcrm.config.LoginComIp.vindoDe;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Atrás do proxy: com LOGIN_LIMITE_CABECALHO_IP definido, o IP do cliente vem desse cabeçalho (que o proxy
 * reescreve) e todos os outros continuam ignorados. A conexão chega sempre do mesmo endereço, o do proxy.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "app.login-limite.cabecalho-ip=CF-Connecting-IP")
class LimiteLoginCabecalhoIntegracaoTest {

    private static final String PROXY = "10.20.30.40";

    @Autowired
    private MockMvc mockMvc;

    private static RequestPostProcessor viaProxy(String cabecalho, String valor) {
        return comCabecalho(vindoDe(PROXY), cabecalho, valor);
    }

    @Test
    void cadaClienteAtrasDoProxy_temOSeuProprioLimite() throws Exception {
        for (int i = 0; i < 5; i++) {
            entrar(mockMvc, viaProxy("CF-Connecting-IP", "203.0.113.1"), EMAIL, "errada")
                    .andExpect(status().isUnauthorized());
        }

        entrar(mockMvc, viaProxy("CF-Connecting-IP", "203.0.113.1"), EMAIL, SENHA_CERTA)
                .andExpect(status().isTooManyRequests());
        entrar(mockMvc, viaProxy("CF-Connecting-IP", "203.0.113.2"), EMAIL, SENHA_CERTA)
                .andExpect(status().isOk());
    }

    // O X-Forwarded-For (forjável) não é lido: trocá-lo não libera o IP bloqueado.
    @Test
    void xForwardedForForjado_naoLiberaOClienteBloqueado() throws Exception {
        for (int i = 0; i < 5; i++) {
            entrar(mockMvc, viaProxy("CF-Connecting-IP", "203.0.113.3"), EMAIL, "errada")
                    .andExpect(status().isUnauthorized());
        }

        entrar(mockMvc, comCabecalho(viaProxy("CF-Connecting-IP", "203.0.113.3"), "X-Forwarded-For", "198.51.100.99"),
                EMAIL, SENHA_CERTA).andExpect(status().isTooManyRequests());
    }

    // Cabeçalho ausente ou inválido: volta para o endereço da conexão (o do proxy), sem aceitar texto qualquer.
    @Test
    void cabecalhoInvalido_usaOEnderecoDaConexao() throws Exception {
        for (int i = 0; i < 5; i++) {
            entrar(mockMvc, viaProxy("CF-Connecting-IP", "nao-e-ip"), EMAIL, "errada")
                    .andExpect(status().isUnauthorized());
        }

        entrar(mockMvc, vindoDe(PROXY), EMAIL, SENHA_CERTA).andExpect(status().isTooManyRequests());
        entrar(mockMvc, viaProxy("CF-Connecting-IP", "203.0.113.4"), EMAIL, SENHA_CERTA)
                .andExpect(status().isOk());
    }
}
