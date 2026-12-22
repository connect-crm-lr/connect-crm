package br.com.lrrepresentacoes.connectcrm.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class LimiteTentativasLoginTest {

    private static final String IP = "203.0.113.10";
    private static final String EMAIL = "revendedor@lr.com.br";

    private RelogioDeTeste relogio;
    private LimiteTentativasLogin limite;

    @BeforeEach
    void configurar() {
        relogio = new RelogioDeTeste();
        limite = novo(5, 20, 15, 10_000);
    }

    private LimiteTentativasLogin novo(int porIpEmail, int porIp, long janelaMinutos, int maxChaves) {
        return new LimiteTentativasLogin(relogio, porIpEmail, porIp, janelaMinutos, maxChaves);
    }

    private void falhar(int vezes, String ip, String email) {
        for (int i = 0; i < vezes; i++) {
            limite.registrarFalha(ip, email);
        }
    }

    @Test
    void abaixoDoLimite_naoBloqueia() {
        falhar(4, IP, EMAIL);

        assertThat(limite.tempoDeEspera(IP, EMAIL)).isEmpty();
    }

    @Test
    void noLimiteDeIpEEmail_bloqueiaAAtingida_eAFalhaQueAtingeAvisa() {
        falhar(4, IP, EMAIL);

        assertThat(limite.registrarFalha(IP, EMAIL)).isTrue();   // a 5ª falha atinge o limite
        assertThat(limite.tempoDeEspera(IP, EMAIL)).hasValue(Duration.ofMinutes(15));
        assertThat(limite.registrarFalha("198.51.100.1", "outro@lr.com.br")).isFalse();
    }

    // Só por IP + e-mail: o mesmo e-mail vindo de outro IP não é afetado (ninguém tranca o usuário de fora).
    @Test
    void bloqueioPorIpEEmail_naoAtingeOMesmoEmailEmOutroIp() {
        falhar(5, IP, EMAIL);

        assertThat(limite.tempoDeEspera(IP, EMAIL)).isPresent();
        assertThat(limite.tempoDeEspera("198.51.100.1", EMAIL)).isEmpty();
    }

    @Test
    void nuncaBloqueiaSoPeloEmail_mesmoComFalhasDeMuitosIps() {
        for (int i = 1; i <= 100; i++) {
            limite.registrarFalha("198.51.100." + i, EMAIL);
        }

        assertThat(limite.tempoDeEspera("203.0.113.99", EMAIL)).isEmpty();
    }

    @Test
    void limiteDoIp_somaTodosOsEmails() {
        for (int i = 1; i <= 19; i++) {
            limite.registrarFalha(IP, "pessoa" + i + "@lr.com.br");
        }
        assertThat(limite.tempoDeEspera(IP, "nova@lr.com.br")).isEmpty();

        assertThat(limite.registrarFalha(IP, "pessoa20@lr.com.br")).isTrue();

        assertThat(limite.tempoDeEspera(IP, "nova@lr.com.br")).isPresent();   // qualquer e-mail, deste IP
        assertThat(limite.tempoDeEspera("198.51.100.1", "nova@lr.com.br")).isEmpty();
    }

    @Test
    void loginCerto_zeraSoAContagemDoIpEEmail() {
        falhar(4, IP, EMAIL);
        falhar(1, IP, "outro@lr.com.br");

        limite.zerar(IP, EMAIL);

        // Recomeça do zero: precisa de 5 falhas de novo para bloquear.
        falhar(4, IP, EMAIL);
        assertThat(limite.tempoDeEspera(IP, EMAIL)).isEmpty();
        // A contagem do IP continuou: 4 + 1 + 4 falhas.
        falhar(11, IP, "mais@lr.com.br");
        assertThat(limite.tempoDeEspera(IP, "qualquer@lr.com.br")).isPresent();
    }

    @Test
    void depoisDaJanela_aFalhaExpiraEODesbloqueio_acontece() {
        falhar(5, IP, EMAIL);
        assertThat(limite.tempoDeEspera(IP, EMAIL)).isPresent();

        relogio.avancar(Duration.ofMinutes(14).plusSeconds(59));
        assertThat(limite.tempoDeEspera(IP, EMAIL)).hasValue(Duration.ofSeconds(1));

        relogio.avancar(Duration.ofSeconds(1));
        assertThat(limite.tempoDeEspera(IP, EMAIL)).isEmpty();
    }

    // Janela deslizante: o tempo de espera conta a partir da falha mais antiga, não da última.
    @Test
    void tempoDeEspera_contaDaFalhaMaisAntigaDaJanela() {
        falhar(1, IP, EMAIL);
        relogio.avancar(Duration.ofMinutes(10));
        falhar(4, IP, EMAIL);

        assertThat(limite.tempoDeEspera(IP, EMAIL)).hasValue(Duration.ofMinutes(5));

        relogio.avancar(Duration.ofMinutes(5));
        // A primeira falha saiu da janela: restam 4, abaixo do limite.
        assertThat(limite.tempoDeEspera(IP, EMAIL)).isEmpty();
    }

    @Test
    void emailComMaiusculasEEspacos_contaComoOMesmo() {
        limite.registrarFalha(IP, LimiteTentativasLogin.normalizarEmail("  Revendedor@LR.com.br "));
        falhar(4, IP, LimiteTentativasLogin.normalizarEmail("REVENDEDOR@lr.COM.br"));

        assertThat(limite.tempoDeEspera(IP, LimiteTentativasLogin.normalizarEmail("revendedor@lr.com.br"))).isPresent();
    }

    @Test
    void normalizarEmail_cortaOQueExcedeOTamanhoDeUmEmail() {
        String enorme = "a".repeat(5_000) + "@lr.com.br";

        assertThat(LimiteTentativasLogin.normalizarEmail(enorme)).hasSize(254);
        assertThat(LimiteTentativasLogin.normalizarEmail(null)).isEmpty();
    }

    @Test
    void tamanhoMaximo_descartaAChaveUsadaHaMaisTempo() {
        LimiteTentativasLogin pequeno = novo(5, 20, 15, 3);
        for (int i = 1; i <= 10; i++) {
            pequeno.registrarFalha("198.51.100." + i, "pessoa@lr.com.br");
        }

        // 3 chaves por contagem (IP + e-mail e IP): nunca passa disso, por mais IPs que apareçam.
        assertThat(pequeno.chavesGuardadas()).isEqualTo(6);
    }

    @Test
    void chavesComFalhasVencidas_saemDaMemoria() {
        for (int i = 1; i <= 50; i++) {
            limite.registrarFalha("198.51.100." + i, "pessoa@lr.com.br");
        }
        assertThat(limite.chavesGuardadas()).isEqualTo(100);

        relogio.avancar(Duration.ofMinutes(16));
        limite.registrarFalha("203.0.113.77", "nova@lr.com.br");   // a varredura roda junto com o registro

        assertThat(limite.chavesGuardadas()).isEqualTo(2);
    }
}
