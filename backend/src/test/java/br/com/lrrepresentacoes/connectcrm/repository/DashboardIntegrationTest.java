package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.EstagioNegociacao;
import br.com.lrrepresentacoes.connectcrm.model.StatusPedido;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Integração com o PostgreSQL real: confere as consultas do Dashboard (JPQL validada pelo
 * Hibernate e executada no banco). Os dados entram por SQL para fixar data_pedido e estágio.
 * O banco pode já ter outros dados, então os testes comparam a diferença (antes x depois).
 * Cada teste roda numa transação desfeita no fim (@Transactional), então o banco não muda.
 */
@SpringBootTest
@Transactional
class DashboardIntegrationTest {

    // Usuário inicial criado pela V2.
    private static final String EMAIL_V2 = "revendedor@lrrepresentacoes.com.br";

    // Mês fixo e afastado de dados reais, para não depender do dia em que o teste roda.
    private static final LocalDateTime INICIO = LocalDateTime.of(2030, 3, 1, 0, 0);
    private static final LocalDateTime FIM = LocalDateTime.of(2030, 4, 1, 0, 0);

    @Autowired
    private PedidoRepository pedidoRepository;

    @Autowired
    private NegociacaoRepository negociacaoRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Long idUsuario;
    private Long idCliente;

    @BeforeEach
    void criarCliente() {
        idUsuario = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                Long.class, EMAIL_V2);
        idCliente = jdbcTemplate.queryForObject("""
                INSERT INTO cliente (id_usuario, nome, telefone) VALUES (?, 'IT Dashboard', '5562999990000')
                RETURNING id_cliente
                """, Long.class, idUsuario);
    }

    private void pedido(LocalDateTime data, String status, String total) {
        jdbcTemplate.update("""
                INSERT INTO pedido (id_cliente, id_usuario, data_pedido, forma_pagamento, status, total)
                VALUES (?, ?, ?, 'A_VISTA', ?, ?)
                """, idCliente, idUsuario, data, status, new BigDecimal(total));
    }

    // Soma por status devolvida pela consulta, por status (PAGO e EM_ABERTO; nunca CANCELADO).
    private Map<StatusPedido, BigDecimal> somas(LocalDateTime inicio, LocalDateTime fim) {
        Map<StatusPedido, BigDecimal> porStatus = new EnumMap<>(StatusPedido.class);
        for (Object[] linha : pedidoRepository.somarVendasPorStatusEntre(inicio, fim)) {
            porStatus.put((StatusPedido) linha[0], (BigDecimal) linha[1]);
        }
        return porStatus;
    }

    private static BigDecimal soma(Map<StatusPedido, BigDecimal> somas, StatusPedido status) {
        return somas.getOrDefault(status, BigDecimal.ZERO);
    }

    // CT-RF021-01 e regra 6.2: soma só pedidos do mês, separados em PAGO e EM_ABERTO; cancelado e outro
    // mês ficam fora; o limite final é exclusivo.
    @Test
    @Tag("regressao")
    @DisplayName("Regressão #73: vendas do mês respeitam o fuso de São Paulo")
    void somarVendasPorStatusEntre_separaPagoEEmAbertoEIgnoraCanceladosEPedidosForaDoMes() {
        Map<StatusPedido, BigDecimal> antes = somas(INICIO, FIM);
        long qtdAntes = pedidoRepository.contarVendasEntre(INICIO, FIM);

        pedido(INICIO, "PAGO", "100.00");                         // primeiro instante do mês: entra
        pedido(INICIO.plusDays(3), "PAGO", "20.25");              // outro pago: soma no recebido
        pedido(INICIO.plusDays(10), "EM_ABERTO", "50.50");        // em aberto: entra, a receber
        pedido(INICIO.plusDays(5), "CANCELADO", "999.00");        // cancelado: fora (regra 6.2)
        pedido(INICIO.minusSeconds(1), "PAGO", "300.00");         // mês anterior: fora
        pedido(INICIO.minusDays(2), "EM_ABERTO", "70.00");        // mês anterior, em aberto: fora
        pedido(FIM, "PAGO", "400.00");                            // primeiro instante do mês seguinte: fora

        Map<StatusPedido, BigDecimal> depois = somas(INICIO, FIM);
        BigDecimal recebido = soma(depois, StatusPedido.PAGO).subtract(soma(antes, StatusPedido.PAGO));
        BigDecimal aReceber = soma(depois, StatusPedido.EM_ABERTO).subtract(soma(antes, StatusPedido.EM_ABERTO));
        assertThat(recebido).isEqualByComparingTo("120.25");
        assertThat(aReceber).isEqualByComparingTo("50.50");
        // Recebido + a receber = vendas do mês (os dois somam o que a consulta antiga chamava de vendas).
        assertThat(recebido.add(aReceber)).isEqualByComparingTo("170.75");
        // Cancelado não aparece em nenhuma linha da consulta.
        assertThat(depois).doesNotContainKey(StatusPedido.CANCELADO);
        assertThat(pedidoRepository.contarVendasEntre(INICIO, FIM) - qtdAntes).isEqualTo(3);
    }

    // Mês sem nenhum pedido: a consulta não devolve linhas, e o service transforma isso em 0,00.
    @Test
    void somarVendasPorStatusEntre_mesSemPedidos_naoDevolveLinhas() {
        LocalDateTime inicioVazio = LocalDateTime.of(2031, 1, 1, 0, 0);

        assertThat(pedidoRepository.somarVendasPorStatusEntre(inicioVazio, inicioVazio.plusMonths(1))).isEmpty();
    }

    // CT-RF021-02: a contagem agrupa por estágio e devolve o enum.
    @Test
    void contarPorEstagio_agrupaAsNegociacoesPorEtapa() {
        Map<EstagioNegociacao, Long> antes = contagem();

        for (String estagio : List.of("AGUARDANDO_RESPOSTA", "AGUARDANDO_RESPOSTA", "PERDIDA")) {
            jdbcTemplate.update("""
                    INSERT INTO negociacao (id_cliente, id_usuario, descricao, estagio)
                    VALUES (?, ?, 'IT negociação', ?)
                    """, idCliente, idUsuario, estagio);
        }

        Map<EstagioNegociacao, Long> depois = contagem();
        assertThat(depois.getOrDefault(EstagioNegociacao.AGUARDANDO_RESPOSTA, 0L)
                - antes.getOrDefault(EstagioNegociacao.AGUARDANDO_RESPOSTA, 0L)).isEqualTo(2);
        assertThat(depois.getOrDefault(EstagioNegociacao.PERDIDA, 0L)
                - antes.getOrDefault(EstagioNegociacao.PERDIDA, 0L)).isEqualTo(1);
    }

    private Map<EstagioNegociacao, Long> contagem() {
        return negociacaoRepository.contarPorEstagio().stream()
                .collect(Collectors.toMap(l -> (EstagioNegociacao) l[0], l -> ((Number) l[1]).longValue()));
    }
}
