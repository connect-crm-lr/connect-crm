package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.TecidoFoto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TecidoFotoRepository extends JpaRepository<TecidoFoto, Long> {

    // Projeção: a listagem do catálogo precisa só de quando a foto mudou, nunca dos bytes.
    interface Atualizacao {
        Long getIdTecido();

        LocalDateTime getAtualizadoEm();
    }

    @Query("""
            SELECT f.idTecido AS idTecido, f.atualizadoEm AS atualizadoEm
            FROM TecidoFoto f
            WHERE f.idTecido IN :ids
            """)
    List<Atualizacao> buscarAtualizacoes(@Param("ids") Collection<Long> ids);

    @Query("SELECT f.atualizadoEm FROM TecidoFoto f WHERE f.idTecido = :idTecido")
    Optional<LocalDateTime> buscarAtualizadoEm(@Param("idTecido") Long idTecido);
}
