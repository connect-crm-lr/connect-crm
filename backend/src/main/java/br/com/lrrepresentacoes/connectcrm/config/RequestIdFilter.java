package br.com.lrrepresentacoes.connectcrm.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Dá um ID a cada requisição: usa o cabeçalho X-Request-Id recebido ou gera um UUID.
 * O ID vai para o MDC (aparece nas linhas de log da requisição) e volta na resposta,
 * para ligar o que o cliente viu ao que o servidor registrou.
 * Roda antes dos outros filtros, então vale também para respostas 401 do Spring Security.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestIdFilter extends OncePerRequestFilter {

    static final String CABECALHO = "X-Request-Id";
    static final String CHAVE_MDC = "requestId";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain cadeia)
            throws ServletException, IOException {
        String id = request.getHeader(CABECALHO);
        if (id == null || id.isBlank()) {
            id = UUID.randomUUID().toString();
        }
        MDC.put(CHAVE_MDC, id);
        // Antes da cadeia: depois que a resposta é enviada, não dá mais para acrescentar cabeçalho.
        response.setHeader(CABECALHO, id);
        try {
            cadeia.doFilter(request, response);
        } finally {
            // A thread é reaproveitada pelo servidor: sem limpar, o ID vazaria para outra requisição.
            MDC.remove(CHAVE_MDC);
        }
    }
}
