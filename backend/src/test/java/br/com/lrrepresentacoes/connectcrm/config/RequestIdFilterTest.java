package br.com.lrrepresentacoes.connectcrm.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
    void cabecalhoNoLimiteDe64_eMantido() throws Exception {
        String noLimite = "Ab0._-" + "x".repeat(58);
        requisicao.addHeader("X-Request-Id", noLimite);

        filtro.doFilter(requisicao, resposta, (req, res) -> { });

        assertThat(noLimite).hasSize(64);
        assertThat(resposta.getHeader("X-Request-Id")).isEqualTo(noLimite);
    }

    @Test
    void cabecalhoComMaisDe64_viraUuidNoLogENaResposta() throws Exception {
        assertTrocadoPorUuid("x".repeat(65));
    }

    @ParameterizedTest
    @ValueSource(strings = {"com espaco", "acentuação", "a/b", "id;drop", "linha\nfalsa", "fim\n"})
    void cabecalhoComCaractereInvalido_viraUuidNoLogENaResposta(String recebido) throws Exception {
        assertTrocadoPorUuid(recebido);
    }

    private void assertTrocadoPorUuid(String recebido) throws Exception {
        requisicao.addHeader("X-Request-Id", recebido);
        AtomicReference<String> noMdc = new AtomicReference<>();

        filtro.doFilter(requisicao, resposta, (req, res) -> noMdc.set(MDC.get("requestId")));

        String id = resposta.getHeader("X-Request-Id");
        assertThat(id).isNotEqualTo(recebido);
        assertThat(UUID.fromString(id).toString()).isEqualTo(id);
        assertThat(noMdc.get()).isEqualTo(id);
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
