package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.ClienteResponse;
import br.com.lrrepresentacoes.connectcrm.dto.PaginaResponse;
import br.com.lrrepresentacoes.connectcrm.exception.ParametroInvalidoException;
import br.com.lrrepresentacoes.connectcrm.model.Cliente;
import br.com.lrrepresentacoes.connectcrm.model.Usuario;
import br.com.lrrepresentacoes.connectcrm.repository.ClienteRepository;
import br.com.lrrepresentacoes.connectcrm.repository.TagRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClientePaginacaoServiceTest {

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private TagRepository tagRepository;

    @Mock
    private UsuarioLogadoService usuarioLogadoService;

    @InjectMocks
    private ClienteService clienteService;

    private static Cliente cliente(String nome) {
        return new Cliente(new Usuario("Revendedor", "r@exemplo.com", "hash"), nome, "5562999998888",
                null, null, "Goiânia", "GO");
    }

    @Test
    void listarPagina_repassaOsFiltrosEMontaAPagina() {
        when(clienteRepository.buscarIdsDaPagina("%bella\\_%", 3L, true, PageRequest.of(1, 2)))
                .thenReturn(new PageImpl<>(List.of(8L, 9L), PageRequest.of(1, 2), 5));
        when(clienteRepository.listarPorIds(List.of(8L, 9L)))
                .thenReturn(List.of(cliente("Bella_A"), cliente("Bella_B")));

        PaginaResponse<ClienteResponse> pagina = clienteService.listarPagina(" Bella_ ", 3L, true, 1, 2);

        assertThat(pagina.itens()).extracting(ClienteResponse::nome).containsExactly("Bella_A", "Bella_B");
        assertThat(pagina.pagina()).isEqualTo(1);
        assertThat(pagina.tamanho()).isEqualTo(2);
        assertThat(pagina.totalItens()).isEqualTo(5);
        assertThat(pagina.totalPaginas()).isEqualTo(3);
    }

    @Test
    void listarPagina_semResultado_naoBuscaOsClientes() {
        when(clienteRepository.buscarIdsDaPagina("%", null, false, PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 20), 0));

        PaginaResponse<ClienteResponse> pagina = clienteService.listarPagina(null, null, false, 0, 20);

        assertThat(pagina.itens()).isEmpty();
        assertThat(pagina.totalItens()).isZero();
        assertThat(pagina.totalPaginas()).isZero();
        verify(clienteRepository, never()).listarPorIds(any());
    }

    @ParameterizedTest
    @CsvSource({"-1, 20, page", "0, 0, size", "0, 101, size", "0, -5, size", "2147483647, 100, page"})
    void listarPagina_parametroForaDoAceito_recusaSemConsultar(int page, int size, String parametro) {
        assertThatThrownBy(() -> clienteService.listarPagina(null, null, false, page, size))
                .isInstanceOf(ParametroInvalidoException.class)
                .hasMessageContaining("'" + parametro + "'");
        verifyNoInteractions(clienteRepository);
    }
}
