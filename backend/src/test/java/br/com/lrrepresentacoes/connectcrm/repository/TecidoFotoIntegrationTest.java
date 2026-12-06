package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.model.Tecido;
import br.com.lrrepresentacoes.connectcrm.model.TecidoFoto;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Integração com o PostgreSQL real (migration V4 aplicada pelo Flyway): gravar, ler, substituir,
 * apagar em cascata e as restrições da tabela tecido_foto. Cada teste roda numa transação desfeita
 * no fim (@Transactional), então o banco não muda.
 */
@SpringBootTest
@Transactional
class TecidoFotoIntegrationTest {

    // Inclui bytes 0x00 e acima de 0x7F: o bytea precisa devolver exatamente o que recebeu.
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, (byte) 0xFF, 0x7F};

    @Autowired
    private TecidoRepository tecidoRepository;

    @Autowired
    private TecidoFotoRepository tecidoFotoRepository;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Tecido tecido;

    @BeforeEach
    void criarTecido() {
        tecido = tecidoRepository.saveAndFlush(new Tecido("IT Foto Linho", "100% Linho", 185,
                new BigDecimal("1.40"), new BigDecimal("42.50"), null));
    }

    private int fotosDoTecido(Long idTecido) {
        return jdbcTemplate.queryForObject("SELECT count(*) FROM tecido_foto WHERE id_tecido = ?",
                Integer.class, idTecido);
    }

    @Test
    void gravarELer_devolveOsMesmosBytesEOTipo() {
        tecidoFotoRepository.saveAndFlush(new TecidoFoto(tecido.getId(), PNG, "image/png"));
        entityManager.clear(); // força a leitura do banco, e não do cache da sessão

        TecidoFoto lida = tecidoFotoRepository.findById(tecido.getId()).orElseThrow();

        assertThat(lida.getConteudo()).isEqualTo(PNG);
        assertThat(lida.getTipo()).isEqualTo("image/png");
        assertThat(lida.getTamanho()).isEqualTo(PNG.length);
        assertThat(lida.getAtualizadoEm()).isNotNull();
    }

    @Test
    void projecaoDaListagem_trazSoOIdEAData() {
        tecidoFotoRepository.saveAndFlush(new TecidoFoto(tecido.getId(), PNG, "image/png"));
        entityManager.clear();

        List<TecidoFotoRepository.Atualizacao> atualizacoes = tecidoFotoRepository.buscarAtualizacoes(List.of(tecido.getId(), -1L));

        assertThat(atualizacoes).hasSize(1);
        assertThat(atualizacoes.get(0).getIdTecido()).isEqualTo(tecido.getId());
        assertThat(atualizacoes.get(0).getAtualizadoEm()).isNotNull();
        assertThat(tecidoFotoRepository.buscarAtualizadoEm(tecido.getId())).isPresent();
        assertThat(tecidoFotoRepository.buscarAtualizadoEm(-1L)).isEmpty();
    }

    // Uma foto por tecido: gravar de novo no mesmo id troca o conteúdo, e não cria outra linha.
    @Test
    void substituir_mantemUmaSoLinhaPorTecido() {
        tecidoFotoRepository.saveAndFlush(new TecidoFoto(tecido.getId(), PNG, "image/png"));
        entityManager.clear();

        TecidoFoto foto = tecidoFotoRepository.findById(tecido.getId()).orElseThrow();
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00, 0x10};
        foto.substituir(jpeg, "image/jpeg");
        tecidoFotoRepository.saveAndFlush(foto);
        entityManager.clear();

        assertThat(fotosDoTecido(tecido.getId())).isEqualTo(1);
        TecidoFoto lida = tecidoFotoRepository.findById(tecido.getId()).orElseThrow();
        assertThat(lida.getTipo()).isEqualTo("image/jpeg");
        assertThat(lida.getConteudo()).isEqualTo(jpeg);
    }

    @Test
    void remover_apagaAFoto() {
        tecidoFotoRepository.saveAndFlush(new TecidoFoto(tecido.getId(), PNG, "image/png"));

        tecidoFotoRepository.deleteById(tecido.getId());
        tecidoFotoRepository.flush();

        assertThat(fotosDoTecido(tecido.getId())).isZero();
    }

    // ON DELETE CASCADE: se um dia o tecido for apagado do banco, a foto vai junto.
    @Test
    void apagarOTecido_apagaAFotoEmCascata() {
        tecidoFotoRepository.saveAndFlush(new TecidoFoto(tecido.getId(), PNG, "image/png"));
        assertThat(fotosDoTecido(tecido.getId())).isEqualTo(1);

        jdbcTemplate.update("DELETE FROM tecido WHERE id_tecido = ?", tecido.getId());

        assertThat(fotosDoTecido(tecido.getId())).isZero();
    }

    // Restrições do banco: o que escapar do service é recusado aqui.

    @Test
    void banco_recusaTipoForaDaLista() {
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO tecido_foto (id_tecido, conteudo, tipo, tamanho) VALUES (?, ?, 'image/gif', 3)",
                tecido.getId(), new byte[]{1, 2, 3}))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void banco_recusaTamanhoZeroOuAcimaDe2MB() {
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO tecido_foto (id_tecido, conteudo, tipo, tamanho) VALUES (?, ?, 'image/png', 0)",
                tecido.getId(), new byte[]{1}))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void banco_aceitaExatamente2MBERecusa2MBMaisUm() {
        byte[] doisMb = new byte[2 * 1024 * 1024];
        jdbcTemplate.update(
                "INSERT INTO tecido_foto (id_tecido, conteudo, tipo, tamanho) VALUES (?, ?, 'image/png', ?)",
                tecido.getId(), doisMb, doisMb.length);
        assertThat(fotosDoTecido(tecido.getId())).isEqualTo(1);

        Tecido outro = tecidoRepository.saveAndFlush(new Tecido("IT Foto Crepe", null, null, null,
                new BigDecimal("28.90"), null));
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO tecido_foto (id_tecido, conteudo, tipo, tamanho) VALUES (?, ?, 'image/png', ?)",
                outro.getId(), new byte[]{1}, doisMb.length + 1))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void banco_recusaFotoDeTecidoInexistente() {
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO tecido_foto (id_tecido, conteudo, tipo, tamanho) VALUES (-1, ?, 'image/png', 1)",
                new byte[]{1}))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
