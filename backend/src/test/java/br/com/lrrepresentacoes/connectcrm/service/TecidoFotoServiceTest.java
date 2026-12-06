package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.TecidoResponse;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.Tecido;
import br.com.lrrepresentacoes.connectcrm.model.TecidoFoto;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoFotoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TecidoFotoServiceTest {

    private static final int DOIS_MB = 2 * 1024 * 1024;

    @Mock
    private TecidoRepository tecidoRepository;

    @Mock
    private TecidoFotoRepository tecidoFotoRepository;

    @InjectMocks
    private TecidoFotoService fotoService;

    private static Tecido tecidoAtivo() {
        return new Tecido("Linho Natural", "100% Linho", 185, new BigDecimal("1.40"),
                new BigDecimal("42.50"), null);
    }

    private static byte[] jpeg() {
        return new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F'};
    }

    private static byte[] png() {
        return new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13};
    }

    private static byte[] webp() {
        return new byte[]{'R', 'I', 'F', 'F', 0x24, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' '};
    }

    // Completa o conteúdo com zeros até o tamanho pedido, mantendo os bytes de assinatura do começo.
    private static byte[] comTamanho(byte[] assinatura, int tamanho) {
        return Arrays.copyOf(assinatura, tamanho);
    }

    private void tecidoExiste() {
        when(tecidoRepository.findById(1L)).thenReturn(Optional.of(tecidoAtivo()));
    }

    // ----- Tipos aceitos: reconhecidos pelos bytes, não pelo nome nem pelo Content-Type -----

    static Stream<Object[]> tiposAceitos() {
        return Stream.of(
                new Object[]{"JPEG", jpeg(), "image/jpeg"},
                new Object[]{"PNG", png(), "image/png"},
                new Object[]{"WebP", webp(), "image/webp"});
    }

    @ParameterizedTest(name = "{0} é aceito e gravado com o tipo {2}")
    @MethodSource("tiposAceitos")
    void salvar_imagemValida_gravaComOTipoDetectadoPelosBytes(String nome, byte[] conteudo, String tipoEsperado) {
        tecidoExiste();
        when(tecidoFotoRepository.findById(1L)).thenReturn(Optional.empty());
        when(tecidoFotoRepository.save(any(TecidoFoto.class))).thenAnswer(i -> i.getArgument(0));

        TecidoResponse resposta = fotoService.salvar(1L, conteudo);

        ArgumentCaptor<TecidoFoto> gravada = ArgumentCaptor.forClass(TecidoFoto.class);
        verify(tecidoFotoRepository).save(gravada.capture());
        assertThat(gravada.getValue().getTipo()).isEqualTo(tipoEsperado);
        assertThat(gravada.getValue().getTamanho()).isEqualTo(conteudo.length);
        assertThat(gravada.getValue().getConteudo()).isEqualTo(conteudo);
        assertThat(resposta.fotoAtualizadaEm()).isEqualTo(gravada.getValue().getAtualizadoEm()).isNotNull();
    }

    static Stream<Object[]> tiposRecusados() {
        return Stream.of(
                new Object[]{"GIF", "GIF89a".getBytes(StandardCharsets.US_ASCII)},
                new Object[]{"SVG", "<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes(StandardCharsets.UTF_8)},
                new Object[]{"HTML", "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8)},
                new Object[]{"PDF", "%PDF-1.7".getBytes(StandardCharsets.US_ASCII)},
                // RIFF que não é WebP (por exemplo, um áudio WAV).
                new Object[]{"WAV", new byte[]{'R', 'I', 'F', 'F', 0x24, 0, 0, 0, 'W', 'A', 'V', 'E'}},
                // Assinaturas incompletas.
                new Object[]{"JPEG truncado", new byte[]{(byte) 0xFF, (byte) 0xD8}},
                new Object[]{"PNG truncado", new byte[]{(byte) 0x89, 'P', 'N'}});
    }

    @ParameterizedTest(name = "{0} é recusado com 422 e nada é gravado")
    @MethodSource("tiposRecusados")
    void salvar_formatoNaoAceito_recusaENaoGrava(String nome, byte[] conteudo) {
        tecidoExiste();

        assertThatThrownBy(() -> fotoService.salvar(1L, conteudo))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Formato de foto não aceito: envie uma imagem JPEG, PNG ou WebP");
        verify(tecidoFotoRepository, never()).save(any());
    }

    // ----- Tamanho -----

    @Test
    void salvar_comExatamente2MB_aceita() {
        tecidoExiste();
        when(tecidoFotoRepository.findById(1L)).thenReturn(Optional.empty());
        when(tecidoFotoRepository.save(any(TecidoFoto.class))).thenAnswer(i -> i.getArgument(0));

        fotoService.salvar(1L, comTamanho(jpeg(), DOIS_MB));

        verify(tecidoFotoRepository).save(any(TecidoFoto.class));
    }

    @Test
    void salvar_com2MBMaisUmByte_recusaComAMensagemDoLimite() {
        tecidoExiste();

        assertThatThrownBy(() -> fotoService.salvar(1L, comTamanho(jpeg(), DOIS_MB + 1)))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("A foto pode ter no máximo 2 MB");
        verify(tecidoFotoRepository, never()).save(any());
    }

    @Test
    void salvar_arquivoVazio_recusa() {
        tecidoExiste();

        assertThatThrownBy(() -> fotoService.salvar(1L, new byte[0]))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Envie um arquivo de foto");
        verify(tecidoFotoRepository, never()).save(any());
    }

    // ----- Tecido -----

    // Regra 6.5: tecido desativado não recebe alterações até ser reativado.
    @Test
    void salvar_tecidoInativo_recusaENaoGrava() {
        Tecido inativo = tecidoAtivo();
        inativo.desativar();
        when(tecidoRepository.findById(1L)).thenReturn(Optional.of(inativo));

        assertThatThrownBy(() -> fotoService.salvar(1L, jpeg()))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("O tecido está desativado: reative-o antes de enviar a foto");
        verify(tecidoFotoRepository, never()).save(any());
    }

    @Test
    void salvar_tecidoInexistente_responde404() {
        when(tecidoRepository.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> fotoService.salvar(9L, jpeg()))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("Tecido não encontrado");
        verify(tecidoFotoRepository, never()).save(any());
    }

    // ----- Substituição: uma foto por tecido -----

    @Test
    void salvar_quandoJaHaFoto_substituiOConteudoEOTipoSemCriarOutra() {
        tecidoExiste();
        TecidoFoto existente = new TecidoFoto(1L, jpeg(), "image/jpeg");
        var antes = existente.getAtualizadoEm();
        when(tecidoFotoRepository.findById(1L)).thenReturn(Optional.of(existente));
        when(tecidoFotoRepository.save(any(TecidoFoto.class))).thenAnswer(i -> i.getArgument(0));

        TecidoResponse resposta = fotoService.salvar(1L, png());

        ArgumentCaptor<TecidoFoto> gravada = ArgumentCaptor.forClass(TecidoFoto.class);
        verify(tecidoFotoRepository).save(gravada.capture());
        assertThat(gravada.getValue()).isSameAs(existente);
        assertThat(existente.getTipo()).isEqualTo("image/png");
        assertThat(existente.getConteudo()).isEqualTo(png());
        assertThat(existente.getTamanho()).isEqualTo(png().length);
        // A data nova é o que faz o front trocar a URL (?v=) e o navegador buscar a foto nova.
        assertThat(existente.getAtualizadoEm()).isAfterOrEqualTo(antes);
        assertThat(resposta.fotoAtualizadaEm()).isEqualTo(existente.getAtualizadoEm());
    }

    // ----- Buscar e remover -----

    @Test
    void buscar_comFoto_devolveATecidoFoto() {
        TecidoFoto foto = new TecidoFoto(1L, png(), "image/png");
        when(tecidoFotoRepository.findById(1L)).thenReturn(Optional.of(foto));

        assertThat(fotoService.buscar(1L)).isSameAs(foto);
    }

    @Test
    void buscar_semFoto_responde404() {
        when(tecidoFotoRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> fotoService.buscar(1L))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("O tecido não tem foto");
    }

    @Test
    void remover_tecidoExistente_apagaAFoto() {
        tecidoExiste();

        fotoService.remover(1L);

        verify(tecidoFotoRepository).deleteById(1L);
    }

    @Test
    void remover_tecidoInexistente_responde404ENaoApaga() {
        when(tecidoRepository.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> fotoService.remover(9L))
                .isInstanceOf(RecursoNaoEncontradoException.class);
        verify(tecidoFotoRepository, never()).deleteById(any());
    }

    // ----- Detecção do tipo -----

    @Test
    void tipoPelosBytes_naoSeEnganaComONomeOuOContentTypeDoCliente() {
        // O service só recebe os bytes: um .jpg que na verdade é HTML continua recusado.
        assertThat(TecidoFotoService.tipoPelosBytes("<html>".getBytes(StandardCharsets.UTF_8))).isNull();
        assertThat(TecidoFotoService.tipoPelosBytes(jpeg())).isEqualTo("image/jpeg");
        assertThat(TecidoFotoService.tipoPelosBytes(png())).isEqualTo("image/png");
        assertThat(TecidoFotoService.tipoPelosBytes(webp())).isEqualTo("image/webp");
    }
}
