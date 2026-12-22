package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.dto.PaginaResponse;
import br.com.lrrepresentacoes.connectcrm.exception.GlobalExceptionHandler;
import br.com.lrrepresentacoes.connectcrm.model.StatusPedido;
import br.com.lrrepresentacoes.connectcrm.service.ClienteService;
import br.com.lrrepresentacoes.connectcrm.service.PedidoService;
import br.com.lrrepresentacoes.connectcrm.repository.ClienteRepository;
import br.com.lrrepresentacoes.connectcrm.repository.EstoqueRepository;
import br.com.lrrepresentacoes.connectcrm.repository.PedidoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.TagRepository;
import br.com.lrrepresentacoes.connectcrm.service.UsuarioLogadoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Rotas paginadas: parâmetros padrão e recusa de page/size no formato de erro da API. */
@ExtendWith(MockitoExtension.class)
class PaginacaoControllerTest {

    @Mock
    private ClienteService clienteService;

    @Mock
    private PedidoService pedidoService;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private PedidoRepository pedidoRepository;

    @Mock
    private TagRepository tagRepository;

    @Mock
    private EstoqueRepository estoqueRepository;

    @Mock
    private UsuarioLogadoService usuarioLogadoService;

    private static MockMvc mockMvc(Object... controllers) {
        return MockMvcBuilders.standaloneSetup(controllers)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void clientes_semParametros_usaPrimeiraPaginaDe20() throws Exception {
        when(clienteService.listarPagina(null, null, false, 0, 20))
                .thenReturn(new PaginaResponse<>(List.of(), 0, 20, 0, 0));

        mockMvc(new ClienteController(clienteService)).perform(get("/clientes/pagina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens").isArray())
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.tamanho").value(20))
                .andExpect(jsonPath("$.totalItens").value(0))
                .andExpect(jsonPath("$.totalPaginas").value(0));
    }

    @Test
    void clientes_comFiltros_repassaTudo() throws Exception {
        mockMvc(new ClienteController(clienteService)).perform(get("/clientes/pagina")
                        .param("busca", "bella").param("tag", "2").param("inativos", "true")
                        .param("page", "3").param("size", "5"))
                .andExpect(status().isOk());

        verify(clienteService).listarPagina("bella", 2L, true, 3, 5);
    }

    @Test
    void pedidos_semParametros_usaPrimeiraPaginaDe20() throws Exception {
        mockMvc(new PedidoController(pedidoService)).perform(get("/pedidos/pagina"))
                .andExpect(status().isOk());

        verify(pedidoService).listarPagina(null, null, null, null, 0, 20);
    }

    @Test
    void pedidos_comFiltros_repassaTudo() throws Exception {
        mockMvc(new PedidoController(pedidoService)).perform(get("/pedidos/pagina")
                        .param("status", "EM_ABERTO").param("inicio", "2026-11-01").param("fim", "2026-11-30")
                        .param("busca", "#P-0016").param("page", "1").param("size", "10"))
                .andExpect(status().isOk());

        verify(pedidoService).listarPagina(StatusPedido.EM_ABERTO, LocalDate.of(2026, 11, 1),
                LocalDate.of(2026, 11, 30), "#P-0016", 1, 10);
    }

    // Com o service de verdade, a recusa passa pelo GlobalExceptionHandler e vira 400.
    @ParameterizedTest
    @CsvSource({"page, -1", "size, 0", "size, 101", "page, abc", "size, abc"})
    void pageOuSizeInvalidos_respondem400NoPadraoDaApi(String parametro, String valor) throws Exception {
        MockMvc comServices = mockMvc(
                new ClienteController(new ClienteService(clienteRepository, tagRepository, usuarioLogadoService)),
                new PedidoController(new PedidoService(pedidoRepository, estoqueRepository, clienteRepository,
                        usuarioLogadoService)));

        for (String rota : List.of("/clientes/pagina", "/pedidos/pagina")) {
            comServices.perform(get(rota).param(parametro, valor))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400))
                    .andExpect(jsonPath("$.caminho").value(rota))
                    .andExpect(jsonPath("$.mensagem").value(
                            org.hamcrest.Matchers.containsString("'" + parametro + "'")));
        }
        verifyNoInteractions(clienteRepository, pedidoRepository);
    }
}
