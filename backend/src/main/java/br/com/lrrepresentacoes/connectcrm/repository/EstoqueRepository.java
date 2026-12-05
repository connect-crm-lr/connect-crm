package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.Estoque;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EstoqueRepository extends JpaRepository<Estoque, Long> {

    // Tela Estoque: não mostra linhas de tecido desativado (regra 6.5).
    // JOIN FETCH traz o tecido na mesma consulta (evita uma consulta extra por linha).
    @Query("""
            SELECT e FROM Estoque e JOIN FETCH e.tecido t
            WHERE t.ativo = true
            ORDER BY t.nome, e.cor
            """)
    List<Estoque> listarDeTecidosAtivos();

    // Busca pelo nome do tecido ou pela cor ou pelo código; o padrão chega em minúsculas e entre '%'.
    @Query("""
            SELECT e FROM Estoque e JOIN FETCH e.tecido t
            WHERE t.ativo = true
              AND (LOWER(t.nome) LIKE :padrao OR LOWER(e.cor) LIKE :padrao OR LOWER(e.codigo) LIKE :padrao)
            ORDER BY t.nome, e.cor
            """)
    List<Estoque> buscarDeTecidosAtivos(@Param("padrao") String padrao);

    // Estoque baixo = metragem abaixo do limite (regra 6.6: < 20 m), calculado na consulta.
    @Query("""
            SELECT e FROM Estoque e JOIN FETCH e.tecido t
            WHERE t.ativo = true AND e.metragem < :limite
            ORDER BY e.metragem, t.nome
            """)
    List<Estoque> listarAbaixoDe(@Param("limite") BigDecimal limite);

    // Cria a linha tecido + cor com metragem 0, se ainda não existir (regra 6.1, passo 2).
    // ON CONFLICT: na corrida de duas primeiras entradas da mesma cor, a segunda não insere nada.
    // Capturar a exceção não serviria: no PostgreSQL, depois de um erro a transação inteira aborta.
    // Se a linha já existe, o código não é gravado aqui: o service confere e preenche ou recusa.
    @Modifying
    @Query(value = """
            INSERT INTO estoque (id_tecido, codigo, cor)
            VALUES (:idTecido, CAST(:codigo AS VARCHAR), :cor)
            ON CONFLICT ON CONSTRAINT uk_estoque_tecido_cor DO NOTHING
            """, nativeQuery = true)
    int criarSeNaoExistir(@Param("idTecido") Long idTecido, @Param("codigo") String codigo,
                         @Param("cor") String cor);

    // Trava a linha até o fim da transação (SELECT ... FOR UPDATE): duas entradas simultâneas
    // não perdem a soma uma da outra. A cor é comparada exata; o service a normaliza antes.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT e FROM Estoque e
            WHERE e.tecido.id = :idTecido AND e.cor = :cor
            """)
    Optional<Estoque> buscarParaAtualizar(@Param("idTecido") Long idTecido,
                                          @Param("cor") String cor);

    // Trava as linhas do pedido (SELECT ... FOR UPDATE): o segundo pedido espera e lê o saldo já
    // descontado, então dois pedidos não vendem o mesmo metro (regra 6.1).
    // A ordem por id faz todos travarem na mesma sequência e evita deadlock.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Estoque e WHERE e.id IN :ids ORDER BY e.id")
    List<Estoque> buscarPorIdsParaAtualizar(@Param("ids") Collection<Long> ids);
}
