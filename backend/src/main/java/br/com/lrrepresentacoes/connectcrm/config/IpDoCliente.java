package br.com.lrrepresentacoes.connectcrm.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Descobre o IP do cliente para o limite de tentativas de login.
 *
 * Padrão: o endereço da conexão (getRemoteAddr), e NENHUM cabeçalho é lido. O X-Forwarded-For não serve
 * como fonte: quem chama a API pode mandar o cabeçalho com o valor que quiser, e o proxy só acrescenta
 * o endereço dele no fim, então o primeiro valor da lista é forjável e trocá-lo zeraria o limite.
 *
 * Atrás do proxy (Render), todas as conexões chegam do endereço do proxy, e o IP do cliente vem num
 * cabeçalho que a borda reescreve em toda requisição (o Render passa pelo Cloudflare, que define o
 * CF-Connecting-IP e descarta o valor enviado pelo cliente). Esse cabeçalho só deve ser configurado
 * (LOGIN_LIMITE_CABECALHO_IP) quando a API só recebe tráfego pelo proxy; fora dele, o cliente o forjaria.
 * Valor ausente ou que não seja um IP volta para o endereço da conexão.
 */
@Component
public class IpDoCliente {

    private static final Pattern IPV4 =
            Pattern.compile("(25[0-5]|2[0-4]\\d|1?\\d?\\d)(\\.(25[0-5]|2[0-4]\\d|1?\\d?\\d)){3}");
    private static final Pattern IPV6 = Pattern.compile("[0-9a-fA-F:.]{2,45}");

    private final String cabecalho;

    public IpDoCliente(@Value("${app.login-limite.cabecalho-ip:}") String cabecalho) {
        this.cabecalho = cabecalho == null ? "" : cabecalho.trim();
    }

    public String de(HttpServletRequest request) {
        if (!cabecalho.isEmpty()) {
            String valor = request.getHeader(cabecalho);
            if (valor != null && ehIp(valor.trim())) {
                return valor.trim().toLowerCase(Locale.ROOT);
            }
        }
        return request.getRemoteAddr();
    }

    // Só aceita endereço no formato de IP: o valor vira chave da contagem em memória e vai para o log,
    // então não pode ser um texto qualquer nem muito longo.
    static boolean ehIp(String valor) {
        return IPV4.matcher(valor).matches() || (valor.contains(":") && IPV6.matcher(valor).matches());
    }
}
