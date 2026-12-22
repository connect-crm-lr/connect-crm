package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.Pedido;
import br.com.lrrepresentacoes.connectcrm.model.StatusPedido;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    // Trava o pedido até o fim da transação (SELECT ... FOR UPDATE). Pagar e cancelar leem e trocam
    // o status: sem a trava, dois cancelamentos simultâneos devolveriam a metragem duas vezes.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Pedido p WHERE p.id = :id")
    Optional<Pedido> buscarParaAtualizar(@Param("id") Long id);

    // Filtros opcionais (null = sem filtro). Fim EXCLUSIVO: o service passa a meia-noite do dia seguinte.
    // Pedido CANCELADO aparece na lista, com o status (regra 6.2). Cliente e itens vêm na mesma consulta.
    // O CAST é necessário no PostgreSQL: data null usada só em "IS NULL" não tem tipo definido
    // ("could not determine data type of parameter").
    @Query("""
            SELECT DISTINCT p FROM Pedido p
            JOIN FETCH p.cliente c
            LEFT JOIN FETCH p.itens i
            LEFT JOIN FETCH i.estoque e
            LEFT JOIN FETCH e.tecido
            WHERE (:idCliente IS NULL OR c.id = :idCliente)
              AND (:status IS NULL OR p.status = :status)
              AND (CAST(:inicio AS LocalDateTime) IS NULL OR p.dataPedido >= :inicio)
              AND (CAST(:fimExclusivo AS LocalDateTime) IS NULL OR p.dataPedido < :fimExclusivo)
            ORDER BY p.dataPedido DESC, p.id DESC
            """)
    List<Pedido> listar(@Param("idCliente") Long idCliente, @Param("status") StatusPedido status,
                        @Param("inicio") LocalDateTime inicio,
                        @Param("fimExclusivo") LocalDateTime fimExclusivo);

    // Histórico de vendas (RF-022): soma só pedidos que NÃO são CANCELADO (regra 6.2).
    // Sem pedidos, a soma é null (o service troca por zero).
    @Query("""
            SELECT SUM(p.total) FROM Pedido p
            WHERE p.status <> br.com.lrrepresentacoes.connectcrm.model.StatusPedido.CANCELADO
              AND (:status IS NULL OR p.status = :status)
              AND (CAST(:inicio AS LocalDateTime) IS NULL OR p.dataPedido >= :inicio)
              AND (CAST(:fimExclusivo AS LocalDateTime) IS NULL OR p.dataPedido < :fimExclusivo)
            """)
    BigDecimal somarTotalSemCancelados(@Param("status") StatusPedido status,
                                       @Param("inicio") LocalDateTime inicio,
                                       @Param("fimExclusivo") LocalDateTime fimExclusivo);

    // Mesmo filtro da soma: quantos pedidos entraram no total.
    @Query("""
            SELECT COUNT(p) FROM Pedido p
            WHERE p.status <> br.com.lrrepresentacoes.connectcrm.model.StatusPedido.CANCELADO
              AND (:status IS NULL OR p.status = :status)
              AND (CAST(:inicio AS LocalDateTime) IS NULL OR p.dataPedido >= :inicio)
              AND (CAST(:fimExclusivo AS LocalDateTime) IS NULL OR p.dataPedido < :fimExclusivo)
            """)
    long contarSemCancelados(@Param("status") StatusPedido status,
                             @Param("inicio") LocalDateTime inicio,
                             @Param("fimExclusivo") LocalDateTime fimExclusivo);

    // Histórico paginado: só os ids da página, mais novos primeiro (os itens vêm no listarPorIds, porque
    // paginar junto com eles faria o Hibernate trazer tudo e cortar na memória). SQL nativo por causa do
    // normalize do PostgreSQL: separa os acentos da letra (NFD) e os apaga, como a tela fazia, sem precisar
    // da extensão unaccent. "padrao" (null = sem busca) chega do service sem acento, minúsculo e escapado.
    // "numero" só vem quando a busca é um número de pedido; sem ele, o texto também é procurado no número
    // formatado (#p-0016).
    @Query(value = """
            SELECT p.id_pedido FROM pedido p JOIN cliente c ON c.id_cliente = p.id_cliente
            """ + FILTROS_DA_PAGINA + """
            ORDER BY p.data_pedido DESC, p.id_pedido DESC
            """,
            countQuery = """
            SELECT COUNT(*) FROM pedido p JOIN cliente c ON c.id_cliente = p.id_cliente
            """ + FILTROS_DA_PAGINA,
            nativeQuery = true)
    Page<Long> buscarIdsDaPagina(@Param("status") String status,
                                 @Param("inicio") LocalDateTime inicio,
                                 @Param("fimExclusivo") LocalDateTime fimExclusivo,
                                 @Param("padrao") String padrao,
                                 @Param("numero") Long numero,
                                 Pageable pagina);

    String FILTROS_DA_PAGINA = """
            WHERE (CAST(:status AS text) IS NULL OR p.status = CAST(:status AS text))
              AND (CAST(:inicio AS timestamp) IS NULL OR p.data_pedido >= CAST(:inicio AS timestamp))
              AND (CAST(:fimExclusivo AS timestamp) IS NULL OR p.data_pedido < CAST(:fimExclusivo AS timestamp))
              AND (CAST(:padrao AS text) IS NULL
                OR regexp_replace(normalize(lower(c.nome), NFD), '[\\u0300-\\u036f]', '', 'g')
                   LIKE CAST(:padrao AS text) ESCAPE '\\'
                OR p.id_pedido = CAST(:numero AS bigint)
                OR (CAST(:numero AS bigint) IS NULL
                    AND '#p-' || lpad(CAST(p.id_pedido AS text),
                                      greatest(4, length(CAST(p.id_pedido AS text))), '0')
                        LIKE CAST(:padrao AS text) ESCAPE '\\'))
            """;

    // Segundo passo: os pedidos da página, com cliente e itens, na mesma ordem.
    @Query("""
            SELECT DISTINCT p FROM Pedido p
            JOIN FETCH p.cliente
            LEFT JOIN FETCH p.itens i
            LEFT JOIN FETCH i.estoque e
            LEFT JOIN FETCH e.tecido
            WHERE p.id IN :ids
            ORDER BY p.dataPedido DESC, p.id DESC
            """)
    List<Pedido> listarPorIds(@Param("ids") List<Long> ids);

    // Cliente da negociação que originou o pedido (regra 6.1, "Confirmar pedido", passo 2).
    @Query(value = "SELECT id_cliente FROM negociacao WHERE id_negociacao = :idNegociacao", nativeQuery = true)
    Optional<Long> buscarIdClienteDaNegociacao(@Param("idNegociacao") Long idNegociacao);

    // Dashboard, "Vendas do mês" (regra 6.2): soma por status no período [inicio, fim), sem os CANCELADO.
    // Uma consulta só dá os três valores do card (recebido = PAGO, a receber = EM_ABERTO, vendas = os dois
    // somados) a partir dos mesmos dados. Cada linha é {StatusPedido, BigDecimal}; um status sem pedido
    // no período não aparece na lista, e o service o trata como zero.
    @Query("""
            SELECT p.status, SUM(p.total) FROM Pedido p
            WHERE p.status <> br.com.lrrepresentacoes.connectcrm.model.StatusPedido.CANCELADO
              AND p.dataPedido >= :inicio AND p.dataPedido < :fim
            GROUP BY p.status
            """)
    List<Object[]> somarVendasPorStatusEntre(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    // Quantidade de pedidos não cancelados no mesmo período da soma acima.
    @Query("""
            SELECT COUNT(p) FROM Pedido p
            WHERE p.status <> br.com.lrrepresentacoes.connectcrm.model.StatusPedido.CANCELADO
              AND p.dataPedido >= :inicio AND p.dataPedido < :fim
            """)
    long contarVendasEntre(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);
}
