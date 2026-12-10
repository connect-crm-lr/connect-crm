package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.Cliente;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {

    // Nome do cliente em minúsculas e sem acentos, para a busca: o normalize do PostgreSQL separa o acento
    // da letra (NFD) e o regexp_replace o apaga, sem extensão nova. É a mesma normalização da busca de
    // pedidos. O sql() do Hibernate leva o trecho ao banco como está.
    String NOME_SEM_ACENTO = " cast(sql('regexp_replace(normalize(lower(?), NFD), "
            + "''[\\u0300-\\u036f]'', '''', ''g'')', c.nome) as string) ";

    // Tela Clientes (RF-003/RF-004). "padrao" chega do service em minúsculas, sem acentos, entre '%' e escapado
    // ("%" sozinho acha todos). Sem incluirInativos, só os ativos (regra 6.5).
    // O EntityGraph traz as tags na mesma consulta (evita uma consulta extra por cliente).
    @EntityGraph(attributePaths = "tags")
    @Query("""
            SELECT c FROM Cliente c
            WHERE """ + NOME_SEM_ACENTO + """
                    LIKE :padrao ESCAPE '\\'
              AND (c.ativo = true OR :incluirInativos = true)
              AND (:idTag IS NULL OR EXISTS (SELECT t FROM c.tags t WHERE t.id = :idTag))
            ORDER BY c.nome
            """)
    List<Cliente> listar(@Param("padrao") String padrao,
                         @Param("idTag") Long idTag,
                         @Param("incluirInativos") boolean incluirInativos);

    // Paginação da tela Clientes: mesmos filtros e ordem do listar, só os ids da página.
    // São dois passos porque paginar junto com as tags faria o Hibernate trazer tudo e cortar na memória.
    // O id desempata nomes iguais, para um cliente não se repetir nem sumir entre duas páginas.
    @Query(value = """
            SELECT c.id FROM Cliente c
            WHERE """ + NOME_SEM_ACENTO + """
                    LIKE :padrao ESCAPE '\\'
              AND (c.ativo = true OR :incluirInativos = true)
              AND (:idTag IS NULL OR EXISTS (SELECT t FROM c.tags t WHERE t.id = :idTag))
            ORDER BY c.nome, c.id
            """,
            countQuery = """
            SELECT COUNT(c) FROM Cliente c
            WHERE """ + NOME_SEM_ACENTO + """
                    LIKE :padrao ESCAPE '\\'
              AND (c.ativo = true OR :incluirInativos = true)
              AND (:idTag IS NULL OR EXISTS (SELECT t FROM c.tags t WHERE t.id = :idTag))
            """)
    Page<Long> buscarIdsDaPagina(@Param("padrao") String padrao,
                                 @Param("idTag") Long idTag,
                                 @Param("incluirInativos") boolean incluirInativos,
                                 Pageable pagina);

    // Segundo passo: os clientes da página, com as tags, na mesma ordem.
    @EntityGraph(attributePaths = "tags")
    @Query("SELECT c FROM Cliente c WHERE c.id IN :ids ORDER BY c.nome, c.id")
    List<Cliente> listarPorIds(@Param("ids") List<Long> ids);

    // CPF/CNPJ é único (uk_cliente_cpf_cnpj): usado para responder 409 com o nome de quem já tem o documento.
    Optional<Cliente> findByCpfCnpj(String cpfCnpj);

    // "Pedido em aberto" = pedido não pago (regra 6.2).
    @Query(value = "SELECT COUNT(*) FROM pedido WHERE id_cliente = :idCliente AND status = 'EM_ABERTO'",
            nativeQuery = true)
    long contarPedidosEmAberto(@Param("idCliente") Long idCliente);

    // Negociação em andamento = estágio diferente de FECHADA e PERDIDA (regra 6.5).
    @Query(value = """
            SELECT COUNT(*) FROM negociacao
            WHERE id_cliente = :idCliente AND estagio NOT IN ('FECHADA', 'PERDIDA')
            """, nativeQuery = true)
    long contarNegociacoesEmAndamento(@Param("idCliente") Long idCliente);
}
