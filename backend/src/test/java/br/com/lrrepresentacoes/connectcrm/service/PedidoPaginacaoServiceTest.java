package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.PaginaResponse;
import br.com.lrrepresentacoes.connectcrm.dto.PedidoResponse;
import br.com.lrrepresentacoes.connectcrm.exception.ParametroInvalidoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.StatusPedido;
import br.com.lrrepresentacoes.connectcrm.repository.ClienteRepository;
import br.com.lrrepresentacoes.connectcrm.repository.EstoqueRepository;
import br.com.lrrepresentacoes.connectcrm.repository.PedidoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PedidoPaginacaoServiceTest {

    @Mock
    private PedidoRepository pedidoRepository;

    @Mock
    private EstoqueRepository estoqueRepository;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private UsuarioLogadoService usuarioLogadoService;

    @InjectMocks
    private PedidoService pedidoService;

    private void paginaVazia(String status, LocalDateTime inicio, LocalDateTime fim, String padrao, Long numero) {
        when(pedidoRepository.buscarIdsDaPagina(status, inicio, fim, padrao, numero, PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 20), 0));
    }

    // Sem filtros nem busca, tudo chega como null (sem filtro); busca em branco é o mesmo que sem busca.
    @Test
    void listarPagina_semFiltros_naoFiltraNada() {
        paginaVazia(null, null, null, null, null);

        PaginaResponse<PedidoResponse> pagina = pedidoService.listarPagina(null, null, null, "   ", 0, 20);

        assertThat(pagina.itens()).isEmpty();
        assertThat(pagina.totalPaginas()).isZero();
        verify(pedidoRepository, never()).listarPorIds(any());
    }

    // As datas são inclusivas: o fim vira a meia-noite do dia seguinte, como no listar.
    @Test
    void listarPagina_comStatusEPeriodo_repassaOFimExclusivo() {
        LocalDateTime inicio = LocalDateTime.of(2026, 11, 1, 0, 0);
        LocalDateTime fim = LocalDateTime.of(2026, 12, 1, 0, 0);
        paginaVazia("PAGO", inicio, fim, null, null);

        pedidoService.listarPagina(StatusPedido.PAGO, LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                null, 0, 20);

        verify(pedidoRepository).buscarIdsDaPagina("PAGO", inicio, fim, null, null, PageRequest.of(0, 20));
    }

    @Test
    void listarPagina_buscaPorNome_tiraAcentosEMaiusculasEEscapaCuringas() {
        paginaVazia(null, null, null, "%atelie joao 100\\%%", null);

        pedidoService.listarPagina(null, null, null, "  Ateliê JOÃO 100% ", 0, 20);

        verify(pedidoRepository).buscarIdsDaPagina(null, null, null, "%atelie joao 100\\%%", null,
                PageRequest.of(0, 20));
    }

    @ParameterizedTest
    @CsvSource({"16, 16", "#P-0016, 16", "p-0016, 16", "P-16, 16", "#16, 16", "p16, 16"})
    void listarPagina_buscaPorNumero_aceitaOsFormatosDaTela(String busca, long numero) {
        String padrao = "%" + busca.toLowerCase() + "%";
        paginaVazia(null, null, null, padrao, numero);

        pedidoService.listarPagina(null, null, null, busca, 0, 20);

        verify(pedidoRepository).buscarIdsDaPagina(null, null, null, padrao, numero, PageRequest.of(0, 20));
    }

    @Test
    void numeroDoPedido_textoQueNaoENumero_ouGrandeDemais() {
        assertThat(PedidoService.numeroDoPedido("loja 16")).isNull();
        assertThat(PedidoService.numeroDoPedido("#p-00x")).isNull();
        assertThat(PedidoService.numeroDoPedido("")).isNull();
        assertThat(PedidoService.numeroDoPedido("99999999999999999999")).isEqualTo(-1L);
    }

    @ParameterizedTest
    @CsvSource({"-1, 20, page", "0, 0, size", "0, 101, size"})
    void listarPagina_parametroForaDoAceito_recusaSemConsultar(int page, int size, String parametro) {
        assertThatThrownBy(() -> pedidoService.listarPagina(null, null, null, null, page, size))
                .isInstanceOf(ParametroInvalidoException.class)
                .hasMessageContaining("'" + parametro + "'");
        verifyNoInteractions(pedidoRepository);
    }

    @Test
    void listarPagina_periodoInvertido_recusa() {
        assertThatThrownBy(() -> pedidoService.listarPagina(null, LocalDate.of(2026, 12, 2),
                LocalDate.of(2026, 12, 1), null, 0, 20))
                .isInstanceOf(RegraNegocioException.class);
        verifyNoInteractions(pedidoRepository);
    }
}
