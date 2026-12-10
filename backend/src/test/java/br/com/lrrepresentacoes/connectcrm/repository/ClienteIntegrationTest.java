package br.com.lrrepresentacoes.connectcrm.repository;

import br.com.lrrepresentacoes.connectcrm.dto.ClienteRequest;
import br.com.lrrepresentacoes.connectcrm.dto.ClienteResponse;
import br.com.lrrepresentacoes.connectcrm.dto.TagResponse;
import br.com.lrrepresentacoes.connectcrm.exception.ConflitoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.service.ClienteService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Integração com o PostgreSQL real (migrations V1 e V2 aplicadas pelo Flyway).
 * Confere a consulta de listagem, as tags, o UNIQUE do CPF/CNPJ e o bloqueio da
 * desativação com pedidos e negociações gravados de verdade nas tabelas da V1.
 * Cada teste roda numa transação desfeita no fim (@Transactional), então o banco não muda.
 * Os nomes usam o prefixo "IT " para não colidir com dados já existentes no banco local.
 */
@SpringBootTest
@Transactional
class ClienteIntegrationTest {

    // Usuário inicial criado pela V2.
    private static final String EMAIL_V2 = "revendedor@lrrepresentacoes.com.br";

    @Autowired
    private ClienteService clienteService;

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private ClienteResponse bella;
    private ClienteResponse moreno;

    @BeforeEach
    void logarECriarClientes() {
        // Simula a requisição autenticada: o JWT leva o e-mail do usuário como nome.
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(EMAIL_V2, null, List.of()));

        bella = clienteService.criar(new ClienteRequest("IT Ateliê Bella Noiva", "+55 (62) 99999-8888",
                null, null, "Goiânia", "go", List.of("IT Noivas", "it noivas")));
        moreno = clienteService.criar(new ClienteRequest("IT Casa Têxtil Moreno", "55 11 3456-7890",
                null, "98.765.432/0001-98", "São Paulo", "SP", List.of("IT Estofaria")));
        // Grava a cliente_tag agora, para as consultas via JdbcTemplate enxergarem os vínculos.
        clienteRepository.flush();
    }

    @AfterEach
    void sair() {
        SecurityContextHolder.clearContext();
    }

    private Long idUsuarioV2() {
        return jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", Long.class, EMAIL_V2);
    }

    // Critério de aceitação: telefone gravado só com dígitos e DDI 55; cliente gravado com o usuário logado.
    @Test
    void criar_gravaTelefoneSoComDigitosEOUsuarioLogado() {
        var linha = jdbcTemplate.queryForMap(
                "SELECT telefone, cpf_cnpj, uf, id_usuario, ativo FROM cliente WHERE id_cliente = ?", moreno.id());

        assertThat(linha.get("telefone")).isEqualTo("551134567890");
        assertThat(linha.get("cpf_cnpj")).isEqualTo("98765432000198");
        assertThat(linha.get("uf")).isEqualTo("SP");
        assertThat(linha.get("id_usuario")).isEqualTo(idUsuarioV2());
        assertThat(linha.get("ativo")).isEqualTo(true);
    }

    // Regra 6.4: "IT Noivas" e "it noivas" viram uma tag só, gravada uma vez na cliente_tag.
    @Test
    void criar_tagRepetidaViraUmaSoNaClienteTag() {
        Integer vinculos = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM cliente_tag WHERE id_cliente = ?", Integer.class, bella.id());

        assertThat(vinculos).isEqualTo(1);
        assertThat(clienteService.buscarPorId(bella.id()).tags())
                .extracting(TagResponse::nome).containsExactly("IT Noivas");
    }

    // Busca no nome sem diferenciar maiúsculas.
    @Test
    @DisplayName("CT-RF003-04: busca por parte do nome sem diferenciar maiúsculas")
    void listar_buscaPeloNomeSemDiferenciarMaiusculas() {
        assertThat(clienteService.listar("BELLA", null, false))
                .extracting(ClienteResponse::nome)
                .contains("IT Ateliê Bella Noiva")
                .doesNotContain("IT Casa Têxtil Moreno");
    }

    // A busca ignora acentos e maiúsculas nas duas rotas (a lista inteira e a paginada).
    @Test
    @DisplayName("Busca de clientes ignora acentos e maiúsculas")
    void listar_buscaPeloNomeSemDiferenciarAcentos() {
        clienteService.criar(new ClienteRequest("IT João Confecções", "5562999997777",
                null, null, "Goiânia", "GO", List.of()));
        // Nome gravado com o acento decomposto (letra + sinal), como alguns aparelhos enviam.
        clienteService.criar(new ClienteRequest("IT Jose\u0301 Decomposto", "5562999996666",
                null, null, "Goiânia", "GO", List.of()));
        clienteRepository.flush();

        assertBuscaAcha("atelie", "IT Ateliê Bella Noiva");
        assertBuscaAcha("JOAO", "IT João Confecções");
        assertBuscaAcha("joão", "IT João Confecções");
        assertBuscaAcha("confeccoes", "IT João Confecções");
        assertBuscaAcha("textil", "IT Casa Têxtil Moreno");
        assertBuscaAcha("ATELIÊ", "IT Ateliê Bella Noiva");
        assertBuscaAcha("it jose decomposto", "IT Jose\u0301 Decomposto");

        assertThat(clienteService.listar("it nao existe", null, false)).isEmpty();
        assertThat(clienteService.listarPagina("it nao existe", null, false, 0, 20).totalItens()).isZero();
    }

    private void assertBuscaAcha(String busca, String nome) {
        assertThat(clienteService.listar(busca, null, false))
                .as("lista, busca '%s'", busca).extracting(ClienteResponse::nome).contains(nome);
        var pagina = clienteService.listarPagina(busca, null, false, 0, 100);
        assertThat(pagina.itens())
                .as("página, busca '%s'", busca).extracting(ClienteResponse::nome).contains(nome);
        assertThat(pagina.totalItens()).as("total, busca '%s'", busca).isPositive();
    }

    // Filtro por tag: só quem tem a tag; as tags do cliente vêm na resposta.
    @Test
    @DisplayName("CT-RF004-01: filtrar por tag traz só os clientes com a tag")
    void listar_filtraPelaTag() {
        Long idEstofaria = moreno.tags().getFirst().id();

        List<ClienteResponse> resultado = clienteService.listar(null, idEstofaria, false);

        assertThat(resultado).extracting(ClienteResponse::nome)
                .contains("IT Casa Têxtil Moreno")
                .doesNotContain("IT Ateliê Bella Noiva");
        assertThat(resultado).allSatisfy(c ->
                assertThat(c.tags()).extracting(TagResponse::id).contains(idEstofaria));
    }

    // Critério de aceitação: a listagem padrão mostra só os ativos; com "inativos", o desativado aparece.
    @Test
    @DisplayName("CT-RF004-03: o cliente desativado não aparece na listagem padrão")
    void listar_padraoEscondeDesativados_eComInativosMostra() {
        clienteService.desativar(bella.id());

        assertThat(clienteService.listar("it ", null, false))
                .extracting(ClienteResponse::nome).doesNotContain("IT Ateliê Bella Noiva");
        assertThat(clienteService.listar("it ", null, true))
                .extracting(ClienteResponse::nome).contains("IT Ateliê Bella Noiva", "IT Casa Têxtil Moreno");
    }

    // Critério de aceitação: CPF/CNPJ duplicado é recusado (409), com ou sem máscara.
    @Test
    void criar_cpfCnpjJaCadastrado_recusa() {
        assertThatThrownBy(() -> clienteService.criar(new ClienteRequest("IT Outro", "5562988887777",
                null, "98765432000198", null, null, List.of())))
                .isInstanceOf(ConflitoException.class)
                .hasMessageContaining("IT Casa Têxtil Moreno");
    }

    // Critério de aceitação: com pedido EM_ABERTO gravado no banco, a desativação é bloqueada.
    @Test
    @DisplayName("CT-RF020-02: pedido EM_ABERTO gravado no banco bloqueia a desativação")
    void desativar_comPedidoEmAbertoNoBanco_bloqueia() {
        jdbcTemplate.update("INSERT INTO pedido (id_cliente, id_usuario, forma_pagamento, status, total) "
                + "VALUES (?, ?, 'BOLETO', 'EM_ABERTO', 578.00)", bella.id(), idUsuarioV2());

        assertThatThrownBy(() -> clienteService.desativar(bella.id()))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("1 pedido em aberto");
    }

    // Regra 6.5: negociação em andamento bloqueia; FECHADA/PERDIDA e pedido PAGO/CANCELADO não bloqueiam.
    @Test
    @DisplayName("CT-RF020-03: só negociação em andamento e pedido em aberto bloqueiam a desativação")
    void desativar_soConsideraNegociacoesEmAndamentoEPedidosEmAberto() {
        Long idUsuario = idUsuarioV2();
        jdbcTemplate.update("INSERT INTO negociacao (id_cliente, id_usuario, descricao, estagio) "
                + "VALUES (?, ?, 'IT proposta', 'MOSTRUARIO_ENVIADO')", bella.id(), idUsuario);

        assertThatThrownBy(() -> clienteService.desativar(bella.id()))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("1 negociação em andamento");

        jdbcTemplate.update("UPDATE negociacao SET estagio = 'PERDIDA' WHERE id_cliente = ?", bella.id());
        jdbcTemplate.update("INSERT INTO negociacao (id_cliente, id_usuario, descricao, estagio) "
                + "VALUES (?, ?, 'IT fechada', 'FECHADA')", bella.id(), idUsuario);
        jdbcTemplate.update("INSERT INTO pedido (id_cliente, id_usuario, forma_pagamento, status, total) "
                + "VALUES (?, ?, 'A_VISTA', 'PAGO', 100.00), (?, ?, 'CHEQUE', 'CANCELADO', 50.00)",
                bella.id(), idUsuario, bella.id(), idUsuario);

        assertThat(clienteService.desativar(bella.id()).ativo()).isFalse();
    }

    // Regra 6.5: follow-up pendente não bloqueia a desativação (ele só sai de "Pendências de hoje").
    @Test
    @DisplayName("CT-RD016-01: desativar cliente com follow-up pendente é permitido")
    void desativar_comFollowUpPendente_permite() {
        jdbcTemplate.update("INSERT INTO follow_up (id_cliente, id_usuario, data_prevista, descricao) "
                + "VALUES (?, ?, CURRENT_DATE, 'IT retornar sobre o mostruário')", bella.id(), idUsuarioV2());

        assertThat(clienteService.desativar(bella.id()).ativo()).isFalse();
    }

    // RF-024: o cliente desativado pode ser reativado.
    @Test
    @DisplayName("CT-RF024-01: o cliente reativado volta a aparecer na lista")
    void reativar_clienteDesativado_voltaParaAListagemPadrao() {
        clienteService.desativar(moreno.id());
        clienteService.reativar(moreno.id());

        assertThat(clienteService.listar("moreno", null, false))
                .extracting(ClienteResponse::nome).contains("IT Casa Têxtil Moreno");
    }
}
