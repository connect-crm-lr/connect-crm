package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaRequest;
import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.EmpresaLogo;
import br.com.lrrepresentacoes.connectcrm.service.EmpresaLogoService;
import br.com.lrrepresentacoes.connectcrm.service.EmpresaService;
import br.com.lrrepresentacoes.connectcrm.testsupport.ImagensDeTeste;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Integração com o PostgreSQL real (migration V5 aplicada pelo Flyway): uma só empresa, gravar e ler a
 * logo sem alterar os bytes e as restrições das tabelas empresa e empresa_logo. Cada teste roda numa
 * transação desfeita no fim (@Transactional), então o banco não muda, nem se já houver uma empresa nele.
 */
@SpringBootTest
@Transactional
class EmpresaIntegrationTest {

    @Autowired
    private EmpresaService empresaService;

    @Autowired
    private EmpresaLogoService empresaLogoService;

    @Autowired
    private EmpresaLogoRepository empresaLogoRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private EntityManager entityManager;

    @BeforeEach
    void comecarSemEmpresa() {
        // Garante o ponto de partida mesmo num banco que já tenha uma empresa (a logo vai junto, em cascata).
        // Desfeito no fim do teste.
        jdbcTemplate.update("DELETE FROM empresa");
    }

    private int linhas(String tabela) {
        return jdbcTemplate.queryForObject("SELECT count(*) FROM " + tabela, Integer.class);
    }

    private EmpresaRequest dados(String nome) {
        return new EmpresaRequest(nome, "12.345.678/0001-99", "+55 (62) 99999-8888", "contato@exemplo.com.br",
                "Goiânia", "go");
    }

    // Critério de aceite: sem empresa cadastrada, a leitura é previsível e o banco continua sem linhas.
    @Test
    void obter_semEmpresa_devolveTudoNuloENaoCriaLinha() {
        assertThat(empresaService.obter()).isEqualTo(EmpresaResponse.vazia());
        assertThat(linhas("empresa")).isZero();
    }

    // Critério de aceite: salvar duas vezes altera a mesma linha, nunca cria outra.
    @Test
    void salvarDuasVezes_alteraAMesmaLinha() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();
        entityManager.clear();
        EmpresaResponse segunda = empresaService.salvar(
                new EmpresaRequest("Outro Nome", null, null, null, "Anápolis", "GO"));
        entityManager.flush();
        entityManager.clear();

        assertThat(linhas("empresa")).isEqualTo(1);
        var linha = jdbcTemplate.queryForMap("SELECT id_empresa, nome, cnpj, telefone, cidade, uf FROM empresa");
        assertThat(((Number) linha.get("id_empresa")).intValue()).isEqualTo(1);
        assertThat(linha.get("nome")).isEqualTo("Outro Nome");
        assertThat(linha.get("cnpj")).isNull();       // o PUT troca todos os campos
        assertThat(linha.get("telefone")).isNull();
        assertThat(linha.get("cidade")).isEqualTo("Anápolis");
        assertThat(segunda.nome()).isEqualTo("Outro Nome");
        assertThat(empresaService.obter().nome()).isEqualTo("Outro Nome");
    }

    @Test
    void salvar_gravaCnpjETelefoneSoComDigitosEUfEmMaiusculas() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();

        var linha = jdbcTemplate.queryForMap("SELECT cnpj, telefone, uf FROM empresa");
        assertThat(linha.get("cnpj")).isEqualTo("12345678000199");
        assertThat(linha.get("telefone")).isEqualTo("5562999998888");
        assertThat(linha.get("uf")).isEqualTo("GO");
    }

    @Test
    void obter_comEmpresaSemLogo_logoAtualizadaEmNula() {
        empresaService.salvar(dados("Empresa Exemplo"));

        assertThat(empresaService.obter().logoAtualizadaEm()).isNull();
    }

    // A logo volta do banco com exatamente os bytes enviados, e o PNG transparente continua transparente.
    @Test
    void logo_pngTransparente_voltaDoBancoIgualEComAlfa() throws IOException {
        empresaService.salvar(dados("Empresa Exemplo"));
        byte[] original = ImagensDeTeste.pngTransparente(120, 80);

        EmpresaResponse resposta = empresaLogoService.salvar(original);
        entityManager.flush();
        entityManager.clear();

        EmpresaLogo lida = empresaLogoService.buscar();
        assertThat(lida.getConteudo()).isEqualTo(original);
        assertThat(lida.getTipo()).isEqualTo("image/png");
        assertThat(lida.getTamanho()).isEqualTo(original.length);
        BufferedImage imagem = ImageIO.read(new ByteArrayInputStream(lida.getConteudo()));
        assertThat(imagem.getColorModel().hasAlpha()).isTrue();
        assertThat(imagem.getRGB(0, 0) >>> 24).isZero();
        assertThat(resposta.logoAtualizadaEm()).isNotNull();
        assertThat(empresaService.obter().logoAtualizadaEm()).isEqualTo(lida.getAtualizadoEm());
    }

    @Test
    void logo_substituir_mantemUmaSoLinhaETrocaOConteudo() {
        empresaService.salvar(dados("Empresa Exemplo"));
        empresaLogoService.salvar(ImagensDeTeste.jpeg(100, 50));
        entityManager.flush();
        entityManager.clear();

        byte[] nova = ImagensDeTeste.png(60, 60);
        empresaLogoService.salvar(nova);
        entityManager.flush();
        entityManager.clear();

        assertThat(linhas("empresa_logo")).isEqualTo(1);
        EmpresaLogo lida = empresaLogoService.buscar();
        assertThat(lida.getTipo()).isEqualTo("image/png");
        assertThat(lida.getConteudo()).isEqualTo(nova);
    }

    @Test
    void logo_remover_apagaAFotoESobraAEmpresa() {
        empresaService.salvar(dados("Empresa Exemplo"));
        empresaLogoService.salvar(ImagensDeTeste.png(40, 40));
        entityManager.flush();

        empresaLogoService.remover();
        entityManager.flush();

        assertThat(linhas("empresa_logo")).isZero();
        assertThat(linhas("empresa")).isEqualTo(1);
        assertThat(empresaService.obter().logoAtualizadaEm()).isNull();
    }

    @Test
    void logo_semEmpresaCadastrada_eRecusada() {
        assertThatThrownBy(() -> empresaLogoService.salvar(ImagensDeTeste.png(10, 10)))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Cadastre os dados da empresa antes de enviar a logo");
        assertThat(linhas("empresa_logo")).isZero();
    }

    @Test
    void projecaoDaData_devolveSoQuandoHaLogo() {
        empresaService.salvar(dados("Empresa Exemplo"));
        assertThat(empresaLogoRepository.buscarAtualizadoEm((short) 1)).isEmpty();

        empresaLogoService.salvar(ImagensDeTeste.png(10, 10));
        entityManager.flush();

        assertThat(empresaLogoRepository.buscarAtualizadoEm((short) 1)).isPresent();
    }

    // ON DELETE CASCADE: se a empresa for apagada do banco, a logo vai junto.
    @Test
    void apagarAEmpresa_apagaALogoEmCascata() {
        empresaService.salvar(dados("Empresa Exemplo"));
        empresaLogoService.salvar(ImagensDeTeste.png(10, 10));
        entityManager.flush();
        assertThat(linhas("empresa_logo")).isEqualTo(1);

        jdbcTemplate.update("DELETE FROM empresa");

        assertThat(linhas("empresa_logo")).isZero();
    }

    // Restrições do banco: o que escapar do service é recusado aqui. Cada recusa é um teste próprio, porque
    // no PostgreSQL a transação fica abortada depois do primeiro comando que falha.

    private void assertBancoRecusa(String sql, Object... parametros) {
        assertThatThrownBy(() -> jdbcTemplate.update(sql, parametros))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void banco_recusaUmaSegundaEmpresa() {
        assertBancoRecusa("INSERT INTO empresa (id_empresa, nome) VALUES (2, 'Outra')");
    }

    @Test
    void banco_recusaRepetirAChaveDaEmpresa() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();

        assertBancoRecusa("INSERT INTO empresa (id_empresa, nome) VALUES (1, 'Repetida')");
    }

    @Test
    void banco_recusaCnpjComMascara() {
        assertBancoRecusa("INSERT INTO empresa (nome, cnpj) VALUES ('Empresa', '12.345.678/0001-99')");
    }

    @Test
    void banco_recusaTelefoneSemDdi() {
        assertBancoRecusa("INSERT INTO empresa (nome, telefone) VALUES ('Empresa', '62999998888')");
    }

    @Test
    void banco_recusaLogoComTipoForaDaLista() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();

        assertBancoRecusa(
                "INSERT INTO empresa_logo (id_empresa, conteudo, tipo, tamanho) VALUES (1, ?, 'image/webp', 3)",
                new byte[]{1, 2, 3});
    }

    @Test
    void banco_recusaLogoAcimaDe1MB() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();

        assertBancoRecusa(
                "INSERT INTO empresa_logo (id_empresa, conteudo, tipo, tamanho) VALUES (1, ?, 'image/png', 1048577)",
                new byte[]{1});
    }

    @Test
    void banco_recusaLogoComTamanhoZero() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();

        assertBancoRecusa(
                "INSERT INTO empresa_logo (id_empresa, conteudo, tipo, tamanho) VALUES (1, ?, 'image/png', 0)",
                new byte[]{1});
    }

    @Test
    void banco_aceitaLogoDeExatamente1MB() {
        empresaService.salvar(dados("Empresa Exemplo"));
        entityManager.flush();
        byte[] umMb = new byte[1024 * 1024];

        jdbcTemplate.update(
                "INSERT INTO empresa_logo (id_empresa, conteudo, tipo, tamanho) VALUES (1, ?, 'image/png', ?)",
                umMb, umMb.length);

        assertThat(linhas("empresa_logo")).isEqualTo(1);
    }

    @Test
    void banco_recusaLogoDeEmpresaInexistente() {
        assertBancoRecusa(
                "INSERT INTO empresa_logo (id_empresa, conteudo, tipo, tamanho) VALUES (1, ?, 'image/png', 1)",
                new byte[]{1});
    }
}
