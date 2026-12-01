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
import java.util.regex.Pattern;

/**
 * Dá um ID a cada requisição: usa o cabeçalho X-Request-Id recebido, se for válido, ou gera um UUID.
 * O ID vai para o MDC (aparece nas linhas de log da requisição) e volta na resposta,
 * para ligar o que o cliente viu ao que o servidor registrou.
 * Roda antes dos outros filtros, então vale também para respostas 401 do Spring Security.
 */
// Padrão Singleton: o @Component faz o Spring criar uma única instância do filtro.
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestIdFilter extends OncePerRequestFilter {

    static final String CABECALHO = "X-Request-Id";
    static final String CHAVE_MDC = "requestId";

    // O valor vem de fora e vai para o log: só letras, números, ponto, sublinhado e hífen, até 64.
    private static final Pattern ID_VALIDO = Pattern.compile("^[A-Za-z0-9._-]{1,64}$");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain cadeia)
            throws ServletException, IOException {
        String id = request.getHeader(CABECALHO);
        if (id == null || !ID_VALIDO.matcher(id).matches()) {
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
