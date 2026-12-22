package br.com.lrrepresentacoes.connectcrm.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Conta as falhas de login em memória (a API roda numa instância só). Dois limites na mesma janela:
 * por IP + e-mail (padrão 5) e por IP, somando todos os e-mails (padrão 20). NUNCA há limite só pelo
 * e-mail: isso deixaria um terceiro trancar o usuário fora do sistema, de qualquer lugar.
 *
 * Memória limitada de dois jeitos: a falha sai da contagem quando passa a janela (e as chaves sem falha
 * recente são varridas), e cada mapa tem tamanho máximo, descartando a chave usada há mais tempo.
 */
// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@Service
public class LimiteTentativasLogin {

    // Tamanho máximo de um e-mail (RFC 5321): o que passar disso é cortado, para a chave não crescer sem limite.
    private static final int TAMANHO_MAXIMO_EMAIL = 254;

    private final Clock relogio;
    private final Contador porIpEmail;
    private final Contador porIp;

    public LimiteTentativasLogin(Clock relogio,
                                 @Value("${app.login-limite.falhas-ip-email}") int falhasPorIpEEmail,
                                 @Value("${app.login-limite.falhas-ip}") int falhasPorIp,
                                 @Value("${app.login-limite.janela-minutos}") long janelaMinutos,
                                 @Value("${app.login-limite.max-chaves}") int maxChaves) {
        this.relogio = relogio;
        Duration janela = Duration.ofMinutes(janelaMinutos);
        this.porIpEmail = new Contador(falhasPorIpEEmail, janela, maxChaves);
        this.porIp = new Contador(falhasPorIp, janela, maxChaves);
    }

    /** E-mail comparado como no login: sem espaços nas pontas e sem diferenciar maiúsculas. */
    public static String normalizarEmail(String email) {
        String normalizado = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        return normalizado.length() > TAMANHO_MAXIMO_EMAIL ? normalizado.substring(0, TAMANHO_MAXIMO_EMAIL) : normalizado;
    }

    /** Quanto falta para a próxima tentativa; vazio se o IP + e-mail e o IP estão dentro do limite. */
    public synchronized Optional<Duration> tempoDeEspera(String ip, String email) {
        Instant agora = relogio.instant();
        Duration doIpEmail = porIpEmail.espera(chave(ip, email), agora);
        Duration doIp = porIp.espera(ip, agora);
        if (doIpEmail == null && doIp == null) {
            return Optional.empty();
        }
        // Bloqueado pelos dois: vale o que demora mais para liberar.
        Duration espera = doIpEmail == null ? doIp : (doIp == null || doIpEmail.compareTo(doIp) > 0 ? doIpEmail : doIp);
        return Optional.of(espera);
    }

    /** Conta uma falha de login. Devolve true se esta falha fez algum dos limites ser atingido. */
    public synchronized boolean registrarFalha(String ip, String email) {
        Instant agora = relogio.instant();
        boolean atingiuIpEmail = porIpEmail.registrar(chave(ip, email), agora);
        boolean atingiuIp = porIp.registrar(ip, agora);
        return atingiuIpEmail || atingiuIp;
    }

    /** Login certo: zera só a contagem do IP + e-mail. A do IP segue, porque soma os outros e-mails também. */
    public synchronized void zerar(String ip, String email) {
        porIpEmail.remover(chave(ip, email));
    }

    private static String chave(String ip, String email) {
        return ip + "|" + email;
    }

    // Instantes das falhas de cada chave, com poda pela janela e tamanho máximo.
    private static final class Contador {

        private final int limite;
        private final Duration janela;
        private final int maxChaves;
        private final LinkedHashMap<String, ArrayDeque<Instant>> falhas;
        private Instant ultimaVarredura = Instant.MIN;

        Contador(int limite, Duration janela, int maxChaves) {
            this.limite = limite;
            this.janela = janela;
            this.maxChaves = maxChaves;
            // accessOrder = true: o primeiro da fila é a chave usada há mais tempo, a que sai quando o mapa enche.
            this.falhas = new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, ArrayDeque<Instant>> eldest) {
                    return size() > Contador.this.maxChaves;
                }
            };
        }

        // null = dentro do limite; senão, quanto falta para a falha mais antiga sair da janela.
        Duration espera(String chave, Instant agora) {
            ArrayDeque<Instant> instantes = falhas.get(chave);
            if (instantes == null) {
                return null;
            }
            podar(instantes, agora);
            if (instantes.isEmpty()) {
                falhas.remove(chave);
                return null;
            }
            if (instantes.size() < limite) {
                return null;
            }
            return Duration.between(agora, instantes.peekFirst().plus(janela));
        }

        // true se, com esta falha, a chave chegou ao limite.
        boolean registrar(String chave, Instant agora) {
            varrerSeNecessario(agora);
            ArrayDeque<Instant> instantes = falhas.computeIfAbsent(chave, k -> new ArrayDeque<>());
            podar(instantes, agora);
            instantes.addLast(agora);
            return instantes.size() == limite;
        }

        void remover(String chave) {
            falhas.remove(chave);
        }

        private void podar(ArrayDeque<Instant> instantes, Instant agora) {
            while (!instantes.isEmpty() && !instantes.peekFirst().plus(janela).isAfter(agora)) {
                instantes.pollFirst();
            }
        }

        // No máximo uma vez por minuto, tira as chaves cuja última falha já saiu da janela.
        private void varrerSeNecessario(Instant agora) {
            if (ultimaVarredura.plus(Duration.ofMinutes(1)).isAfter(agora)) {
                return;
            }
            ultimaVarredura = agora;
            Iterator<ArrayDeque<Instant>> it = falhas.values().iterator();
            while (it.hasNext()) {
                ArrayDeque<Instant> instantes = it.next();
                if (instantes.isEmpty() || !instantes.peekLast().plus(janela).isAfter(agora)) {
                    it.remove();
                }
            }
        }

        int tamanho() {
            return falhas.size();
        }
    }

    // Só para os testes: quantas chaves estão guardadas.
    synchronized int chavesGuardadas() {
        return porIpEmail.tamanho() + porIp.tamanho();
    }
}
