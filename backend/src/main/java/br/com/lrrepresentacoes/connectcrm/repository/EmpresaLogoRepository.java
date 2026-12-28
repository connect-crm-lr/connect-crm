package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.EmpresaLogo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface EmpresaLogoRepository extends JpaRepository<EmpresaLogo, Short> {

    // Para ler a empresa saber se há logo e quando mudou, sem carregar os bytes.
    @Query("SELECT l.atualizadoEm FROM EmpresaLogo l WHERE l.idEmpresa = :idEmpresa")
    Optional<LocalDateTime> buscarAtualizadoEm(@Param("idEmpresa") Short idEmpresa);
}
