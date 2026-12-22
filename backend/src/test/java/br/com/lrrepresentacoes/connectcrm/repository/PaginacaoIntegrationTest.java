package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.dto.ClienteRequest;
import br.com.lrrepresentacoes.connectcrm.dto.ClienteResponse;
import br.com.lrrepresentacoes.connectcrm.dto.EntradaEstoqueRequest;
import br.com.lrrepresentacoes.connectcrm.dto.ItemPedidoRequest;
import br.com.lrrepresentacoes.connectcrm.dto.PaginaResponse;
import br.com.lrrepresentacoes.connectcrm.dto.PedidoRequest;
import br.com.lrrepresentacoes.connectcrm.dto.PedidoResponse;
import br.com.lrrepresentacoes.connectcrm.model.StatusPedido;
import br.com.lrrepresentacoes.connectcrm.model.Tecido;
import br.com.lrrepresentacoes.connectcrm.service.ClienteService;
import br.com.lrrepresentacoes.connectcrm.service.EstoqueService;
import br.com.lrrepresentacoes.connectcrm.service.PedidoService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Paginação no PostgreSQL real: ordem, totais, última página incompleta e busca. Os dados usam um
 * nome e um ano próprios, porque o banco pode ter outros registros. Cada teste é desfeito no fim.
 */
@SpringBootTest
@Transactional
class PaginacaoIntegrationTest {

    // Usuário inicial criado pela V2.
    private static final String EMAIL_V2 = "revendedor@lrrepresentacoes.com.br";
    private static final LocalDate INICIO = LocalDate.of(2032, 5, 1);
    private static final LocalDate FIM = LocalDate.of(2032, 5, 31);

    @Autowired
    private ClienteService clienteService;

    @Autowired
    private PedidoService pedidoService;

    @Autowired
    private EstoqueService estoqueService;

    @Autowired
    private TecidoRepository tecidoRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private EntityManager entityManager;

    @BeforeEach
    void logar() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(EMAIL_V2, null, List.of()));
    }

    @AfterEach
    void sair() {
        SecurityContextHolder.clearContext();
    }

    private ClienteResponse cliente(String nome, String... tags) {
        return clienteService.criar(new ClienteRequest(nome, "5562999998888", null, null, "Goiânia", "GO",
                List.of(tags)));
    }

    // Pedido por SQL, para fixar a data e o status.
    private long pedido(Long idCliente, LocalDateTime data, String status) {
        entityManager.flush();
        return jdbcTemplate.queryForObject("""
                INSERT INTO pedido (id_cliente, id_usuario, data_pedido, forma_pagamento, status, total)
                SELECT ?, id_usuario, ?, 'A_VISTA', ?, 10.00 FROM usuario WHERE email = ?
                RETURNING id_pedido
                """, Long.class, idCliente, data, status, EMAIL_V2);
    }

    private List<Long> ids(PaginaResponse<PedidoResponse> pagina) {
        return pagina.itens().stream().map(PedidoResponse::id).toList();
    }

    private PaginaResponse<PedidoResponse> buscar(String busca) {
        return pedidoService.listarPagina(null, INICIO, FIM, busca, 0, 100);
    }

    @Test
    void clientes_ordenadosPorNomeComTotaisEUltimaPaginaIncompleta() {
        for (String letra : List.of("C", "A", "E", "B", "D")) {
            cliente("ITPag " + letra, "ITPagTag1", "ITPagTag2"); // duas tags não podem duplicar o cliente
        }

        PaginaResponse<ClienteResponse> primeira = clienteService.listarPagina("itpag", null, false, 0, 2);
        PaginaResponse<ClienteResponse> ultima = clienteService.listarPagina("itpag", null, false, 2, 2);
        PaginaResponse<ClienteResponse> alem = clienteService.listarPagina("itpag", null, false, 7, 2);

        assertThat(primeira.itens()).extracting(ClienteResponse::nome).containsExactly("ITPag A", "ITPag B");
        assertThat(primeira.itens().get(0).tags()).hasSize(2);
        assertThat(primeira.totalItens()).isEqualTo(5);
        assertThat(primeira.totalPaginas()).isEqualTo(3);
        assertThat(ultima.itens()).extracting(ClienteResponse::nome).containsExactly("ITPag E");
        assertThat(alem.itens()).isEmpty();
        assertThat(alem.totalItens()).isEqualTo(5);
    }

    @Test
    void clientes_filtraPorTagEInativos() {
        ClienteResponse comTag = cliente("ITPag Com Tag", "ITPagSoEsta");
        ClienteResponse inativo = cliente("ITPag Inativo", "ITPagSoEsta");
        cliente("ITPag Sem Tag");
        clienteService.desativar(inativo.id());
        Long idTag = jdbcTemplate.queryForObject("SELECT id_tag FROM tag WHERE nome = 'ITPagSoEsta'", Long.class);

        assertThat(clienteService.listarPagina("itpag", idTag, false, 0, 20).itens())
                .extracting(ClienteResponse::id).containsExactly(comTag.id());
        assertThat(clienteService.listarPagina("itpag", idTag, true, 0, 20).totalItens()).isEqualTo(2);
        assertThat(clienteService.listarPagina("itpag", null, false, 0, 20).totalItens()).isEqualTo(2);
    }

    @Test
    void pedidos_maisNovosPrimeiroComDesempatePorIdTotaisEUltimaPaginaIncompleta() {
        Long id = cliente("ITPag Pedidos").id();
        long antigo = pedido(id, INICIO.atTime(8, 0), "PAGO");
        long empateA = pedido(id, INICIO.plusDays(3).atTime(9, 0), "EM_ABERTO");
        long empateB = pedido(id, INICIO.plusDays(3).atTime(9, 0), "CANCELADO");
        long ultimoInstante = pedido(id, FIM.atTime(23, 59, 59), "PAGO");
        long meio = pedido(id, INICIO.plusDays(1).atStartOfDay(), "PAGO");
        pedido(id, INICIO.atStartOfDay().minusSeconds(1), "PAGO");  // antes do período
        pedido(id, FIM.plusDays(1).atStartOfDay(), "PAGO");         // depois do período

        PaginaResponse<PedidoResponse> primeira = pedidoService.listarPagina(null, INICIO, FIM, null, 0, 2);
        PaginaResponse<PedidoResponse> segunda = pedidoService.listarPagina(null, INICIO, FIM, null, 1, 2);
        PaginaResponse<PedidoResponse> terceira = pedidoService.listarPagina(null, INICIO, FIM, null, 2, 2);

        assertThat(ids(primeira)).containsExactly(ultimoInstante, empateB);
        assertThat(ids(segunda)).containsExactly(empateA, meio);
        assertThat(ids(terceira)).containsExactly(antigo);
        assertThat(primeira.totalItens()).isEqualTo(5);
        assertThat(primeira.totalPaginas()).isEqualTo(3);
        assertThat(ids(pedidoService.listarPagina(StatusPedido.PAGO, INICIO, FIM, null, 0, 20)))
                .containsExactly(ultimoInstante, meio, antigo);
    }

    @Test
    void pedidos_buscaPorNomeSemDiferenciarAcentosEMaiusculas() {
        long deJose = pedido(cliente("ITPag Confecções José").id(), INICIO.atTime(10, 0), "PAGO");
        // Nome gravado com o acento decomposto (letra + sinal), como alguns aparelhos enviam.
        long decomposto = pedido(cliente("ITPag Jose\u0301 Decomposto").id(), INICIO.atTime(9, 0), "PAGO");
        pedido(cliente("ITPag Outro_100%").id(), INICIO.atTime(8, 0), "PAGO");

        assertThat(ids(buscar("jose"))).containsExactly(deJose, decomposto);
        assertThat(ids(buscar("  CONFECCOES josé "))).containsExactly(deJose);
        assertThat(ids(buscar("ç"))).contains(deJose);
        // '_' e '%' são procurados como texto, não como curingas.
        assertThat(buscar("outro_100%").totalItens()).isEqualTo(1);
        assertThat(buscar("jos_").totalItens()).isZero();
        assertThat(buscar("nao existe").totalPaginas()).isZero();
    }

    @Test
    void pedidos_buscaPorNumeroNosFormatosDaTela() {
        Long id = cliente("ITPag Numeros").id();
        long alvo = pedido(id, INICIO.atTime(10, 0), "PAGO");
        pedido(id, INICIO.atTime(11, 0), "PAGO");
        String quatro = String.format("%04d", alvo);

        for (String busca : List.of(String.valueOf(alvo), "#P-" + quatro, "p-" + quatro, "P-" + alvo)) {
            assertThat(ids(buscar(busca))).as(busca).containsExactly(alvo);
        }
        // Um pedaço do número formatado ("#p-") acha todos, como a tela fazia.
        assertThat(buscar("#p-").totalItens()).isEqualTo(2);
    }

    @Test
    void pedidos_comVariosItens_naoDuplicaNemEncurtaAPagina() {
        Long id = cliente("ITPag Itens").id();
        Tecido tecido = tecidoRepository.save(new Tecido("ITPag Tecido", null, null, null,
                new BigDecimal("10.00"), null));
        Long azul = estoqueService.registrarEntrada(new EntradaEstoqueRequest(
                tecido.getId(), "Azul", null, new BigDecimal("20.00"), null)).idEstoque();
        Long verde = estoqueService.registrarEntrada(new EntradaEstoqueRequest(
                tecido.getId(), "Verde", null, new BigDecimal("20.00"), null)).idEstoque();
        for (int i = 0; i < 3; i++) {
            pedidoService.confirmar(new PedidoRequest(id, null, "A_VISTA", false, List.of(
                    new ItemPedidoRequest(azul, BigDecimal.ONE), new ItemPedidoRequest(verde, BigDecimal.ONE))));
        }
        entityManager.flush();
        entityManager.clear();

        PaginaResponse<PedidoResponse> pagina = pedidoService.listarPagina(null, null, null, "itpag itens", 0, 2);

        assertThat(pagina.itens()).hasSize(2).allSatisfy(p -> assertThat(p.itens()).hasSize(2));
        assertThat(pagina.totalItens()).isEqualTo(3);
        assertThat(pagina.totalPaginas()).isEqualTo(2);
    }
}
