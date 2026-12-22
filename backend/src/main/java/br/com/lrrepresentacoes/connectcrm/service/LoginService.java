package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.LoginRequest;
import br.com.lrrepresentacoes.connectcrm.dto.LoginResponse;
import br.com.lrrepresentacoes.connectcrm.exception.CredenciaisInvalidasException;
import br.com.lrrepresentacoes.connectcrm.exception.MuitasTentativasException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Optional;

/**
 * Login com limite de tentativas: antes de conferir a senha, vê se o IP (ou o IP + e-mail) já estourou o
 * limite de falhas. Bloqueado, responde 429 sem conferir a senha, mesmo que ela esteja certa: assim quem
 * adivinha senhas não descobre quando acertou.
 */
// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@Service
public class LoginService {

    private static final Logger log = LoggerFactory.getLogger(LoginService.class);

    private final AuthService authService;
    private final LimiteTentativasLogin limite;

    public LoginService(AuthService authService, LimiteTentativasLogin limite) {
        this.authService = authService;
        this.limite = limite;
    }

    public LoginResponse login(LoginRequest request, String ip) {
        String email = LimiteTentativasLogin.normalizarEmail(request.email());

        Optional<Duration> espera = limite.tempoDeEspera(ip, email);
        if (espera.isPresent()) {
            log.debug("Login recusado pelo limite de tentativas: ip={}, email={}", ip, emailMascarado(email));
            throw new MuitasTentativasException(segundos(espera.get()));
        }

        try {
            LoginResponse resposta = authService.login(request);
            limite.zerar(ip, email);
            return resposta;
        } catch (CredenciaisInvalidasException falha) {
            // O aviso sai só na falha que atinge o limite, e não a cada tentativa recusada depois dela:
            // quem martela a API não consegue encher o log.
            if (limite.registrarFalha(ip, email)) {
                log.warn("Limite de falhas de login atingido: ip={}, email={}. Novas tentativas serão recusadas (429)",
                        ip, emailMascarado(email));
            }
            throw falha;
        }
    }

    // Segundos inteiros para cima, no mínimo 1: o cabeçalho Retry-After não aceita 0 nem fração.
    static long segundos(Duration espera) {
        return Math.max(1, (espera.toMillis() + 999) / 1000);
    }

    // "revendedor@lr.com.br" vira "r***@lr.com.br": o log não guarda o e-mail completo.
    static String emailMascarado(String email) {
        int arroba = email.indexOf('@');
        if (arroba < 1) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(arroba);
    }
}
