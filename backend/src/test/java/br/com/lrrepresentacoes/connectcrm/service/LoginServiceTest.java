package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.LoginRequest;
import br.com.lrrepresentacoes.connectcrm.dto.LoginResponse;
import br.com.lrrepresentacoes.connectcrm.exception.CredenciaisInvalidasException;
import br.com.lrrepresentacoes.connectcrm.exception.MuitasTentativasException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoginServiceTest {

    private static final String IP = "203.0.113.10";
    private static final String MENSAGEM = "Muitas tentativas de login. Tente novamente em alguns minutos.";

    @Mock
    private AuthService authService;

    private RelogioDeTeste relogio;
    private LoginService loginService;

    @BeforeEach
    void configurar() {
        relogio = new RelogioDeTeste();
        loginService = new LoginService(authService, new LimiteTentativasLogin(relogio, 5, 20, 15, 10_000));
    }

    private static LoginRequest pedido(String email) {
        return new LoginRequest(email, "senha");
    }

    private void falharLogin(String email, int vezes) {
        for (int i = 0; i < vezes; i++) {
            assertThatThrownBy(() -> loginService.login(pedido(email), IP))
                    .isInstanceOf(CredenciaisInvalidasException.class);
        }
    }

    @Test
    void sextaTentativaErrada_recusaSemConferirASenha() {
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("a@lr.com.br", 5);

        assertThatThrownBy(() -> loginService.login(pedido("a@lr.com.br"), IP))
                .isInstanceOf(MuitasTentativasException.class)
                .hasMessage(MENSAGEM)
                .extracting(e -> ((MuitasTentativasException) e).getSegundosParaTentarDeNovo())
                .isEqualTo(900L);
        // 5 conferências de senha, e a 6ª nem chegou ao AuthService.
        verify(authService, org.mockito.Mockito.times(5)).login(any());
    }

    // Senha certa durante o bloqueio também é recusada: quem adivinha não descobre que acertou.
    @Test
    void senhaCertaDuranteOBloqueio_tambemRecusa() {
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("a@lr.com.br", 5);
        org.mockito.Mockito.reset(authService);

        assertThatThrownBy(() -> loginService.login(pedido("a@lr.com.br"), IP))
                .isInstanceOf(MuitasTentativasException.class);
        verifyNoInteractions(authService);
    }

    // Mesma resposta para e-mail que existe e que não existe: o AuthService já dá o mesmo 401 nos dois.
    @Test
    void emailInexistenteEExistente_recebemAMesmaRecusa() {
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("existe@lr.com.br", 5);
        falharLogin("nao-existe@lr.com.br", 5);

        for (String email : new String[]{"existe@lr.com.br", "nao-existe@lr.com.br"}) {
            assertThatThrownBy(() -> loginService.login(pedido(email), IP))
                    .isInstanceOf(MuitasTentativasException.class)
                    .hasMessage(MENSAGEM);
        }
    }

    @Test
    void loginCerto_zeraAContagemDoIpEEmail() {
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("a@lr.com.br", 4);
        org.mockito.Mockito.reset(authService);
        LoginResponse resposta = LoginResponse.bearer("token", 28800L, "Revendedor");
        when(authService.login(any())).thenReturn(resposta);

        assertThat(loginService.login(pedido("a@lr.com.br"), IP)).isSameAs(resposta);

        org.mockito.Mockito.reset(authService);
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("a@lr.com.br", 5);   // recomeçou: as 5 passam, só a 6ª seria recusada
    }

    @Test
    void outroIp_naoEhBloqueado() {
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("a@lr.com.br", 5);

        assertThatThrownBy(() -> loginService.login(pedido("a@lr.com.br"), "198.51.100.1"))
                .isInstanceOf(CredenciaisInvalidasException.class);   // conferiu a senha: não está bloqueado
    }

    @Test
    void passadaAJanela_voltaAConferirASenha() {
        when(authService.login(any())).thenThrow(new CredenciaisInvalidasException());
        falharLogin("a@lr.com.br", 5);

        relogio.avancar(Duration.ofMinutes(15));

        assertThatThrownBy(() -> loginService.login(pedido("a@lr.com.br"), IP))
                .isInstanceOf(CredenciaisInvalidasException.class);
    }

    @Test
    void emailMascarado_naoMostraOEmailCompleto() {
        assertThat(LoginService.emailMascarado("revendedor@lr.com.br")).isEqualTo("r***@lr.com.br");
        assertThat(LoginService.emailMascarado("sem-arroba")).isEqualTo("***");
        assertThat(LoginService.emailMascarado("")).isEqualTo("***");
    }

    @Test
    void segundos_arredondaParaCimaENuncaDevolveZero() {
        assertThat(LoginService.segundos(Duration.ofMillis(1))).isEqualTo(1);
        assertThat(LoginService.segundos(Duration.ofMillis(1001))).isEqualTo(2);
        assertThat(LoginService.segundos(Duration.ofMinutes(15))).isEqualTo(900);
        assertThat(LoginService.segundos(Duration.ZERO)).isEqualTo(1);
    }
}
