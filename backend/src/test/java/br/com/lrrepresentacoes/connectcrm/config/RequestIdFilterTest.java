package br.com.lrrepresentacoes.connectcrm.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RequestIdFilterTest {

    private final RequestIdFilter filtro = new RequestIdFilter();
    private final MockHttpServletRequest requisicao = new MockHttpServletRequest();
    private final MockHttpServletResponse resposta = new MockHttpServletResponse();

    @Test
    void semCabecalho_geraUuid_colocaNoMdcEDevolveNaResposta() throws Exception {
        AtomicReference<String> noMdc = new AtomicReference<>();

        filtro.doFilter(requisicao, resposta, (req, res) -> noMdc.set(MDC.get("requestId")));

        String id = resposta.getHeader("X-Request-Id");
        assertThat(UUID.fromString(id).toString()).isEqualTo(id);
        assertThat(noMdc.get()).isEqualTo(id);
        assertThat(MDC.get("requestId")).isNull();
    }

    @Test
    void comCabecalho_usaOMesmoId() throws Exception {
        requisicao.addHeader("X-Request-Id", "pedido-123");
        AtomicReference<String> noMdc = new AtomicReference<>();

        filtro.doFilter(requisicao, resposta, (req, res) -> noMdc.set(MDC.get("requestId")));

        assertThat(resposta.getHeader("X-Request-Id")).isEqualTo("pedido-123");
        assertThat(noMdc.get()).isEqualTo("pedido-123");
    }

    @Test
    void cabecalhoEmBranco_geraUuid() throws Exception {
        requisicao.addHeader("X-Request-Id", "   ");

        filtro.doFilter(requisicao, resposta, (req, res) -> { });

        String id = resposta.getHeader("X-Request-Id");
        assertThat(UUID.fromString(id).toString()).isEqualTo(id);
    }

    @Test
    void erroNaCadeia_limpaOMdc() {
        FilterChain comErro = (req, res) -> {
            throw new ServletException("falha");
        };

        assertThatThrownBy(() -> filtro.doFilter(requisicao, resposta, comErro))
                .isInstanceOf(ServletException.class);

        assertThat(MDC.get("requestId")).isNull();
    }
}
