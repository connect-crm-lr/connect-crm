package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.Empresa;
import br.com.lrrepresentacoes.connectcrm.model.EmpresaLogo;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaLogoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaRepository;
import br.com.lrrepresentacoes.connectcrm.testsupport.ImagensDeTeste;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmpresaLogoServiceTest {

    private static final int UM_MB = 1024 * 1024;

    @Mock
    private EmpresaRepository empresaRepository;

    @Mock
    private EmpresaLogoRepository empresaLogoRepository;

    @InjectMocks
    private EmpresaLogoService logoService;

    private void empresaExiste() {
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.of(
                new Empresa("Empresa Exemplo", null, null, null, null, null)));
    }

    private void semLogoAnterior() {
        when(empresaLogoRepository.findById(Empresa.ID)).thenReturn(Optional.empty());
        when(empresaLogoRepository.save(any(EmpresaLogo.class))).thenAnswer(i -> i.getArgument(0));
    }

    static Stream<Object[]> tiposAceitos() {
        return Stream.of(
                new Object[]{"PNG", ImagensDeTeste.png(200, 100), "image/png"},
                new Object[]{"JPEG", ImagensDeTeste.jpeg(200, 100), "image/jpeg"});
    }

    @ParameterizedTest(name = "{0} é aceito e gravado com o tipo {2}")
    @MethodSource("tiposAceitos")
    void salvar_imagemValida_gravaComOTipoDetectadoPelosBytes(String nome, byte[] conteudo, String tipoEsperado) {
        empresaExiste();
        semLogoAnterior();

        EmpresaResponse resposta = logoService.salvar(conteudo);

        ArgumentCaptor<EmpresaLogo> gravada = ArgumentCaptor.forClass(EmpresaLogo.class);
        verify(empresaLogoRepository).save(gravada.capture());
        assertThat(gravada.getValue().getTipo()).isEqualTo(tipoEsperado);
        assertThat(gravada.getValue().getTamanho()).isEqualTo(conteudo.length);
        assertThat(resposta.logoAtualizadaEm()).isEqualTo(gravada.getValue().getAtualizadoEm()).isNotNull();
        assertThat(resposta.nome()).isEqualTo("Empresa Exemplo");
    }

    // Critério de aceite: PNG com fundo transparente continua transparente. A imagem não é reprocessada:
    // os bytes gravados são exatamente os enviados, e o pixel transparente continua com alfa zero.
    @Test
    void salvar_pngTransparente_gravaOsMesmosBytesSemReprocessar() throws IOException {
        byte[] original = ImagensDeTeste.pngTransparente(64, 64);
        empresaExiste();
        semLogoAnterior();

        logoService.salvar(original);

        ArgumentCaptor<EmpresaLogo> gravada = ArgumentCaptor.forClass(EmpresaLogo.class);
        verify(empresaLogoRepository).save(gravada.capture());
        assertThat(gravada.getValue().getConteudo()).isEqualTo(original);
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(gravada.getValue().getConteudo()));
        assertThat(lida.getColorModel().hasAlpha()).isTrue();
        assertThat(lida.getRGB(0, 0) >>> 24).isZero();
        assertThat(lida.getRGB(10, 10) >>> 24).isEqualTo(255);
    }

    static Stream<Object[]> tiposRecusados() {
        return Stream.of(
                new Object[]{"GIF", "GIF89a".getBytes(StandardCharsets.US_ASCII)},
                new Object[]{"WebP", new byte[]{'R', 'I', 'F', 'F', 0x24, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' '}},
                new Object[]{"SVG", "<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes(StandardCharsets.UTF_8)},
                new Object[]{"HTML", "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8)},
                new Object[]{"PDF", "%PDF-1.7".getBytes(StandardCharsets.US_ASCII)},
                new Object[]{"JPEG truncado", new byte[]{(byte) 0xFF, (byte) 0xD8}},
                new Object[]{"PNG truncado", new byte[]{(byte) 0x89, 'P', 'N'}});
    }

    // Critério de aceite: o que não é PNG nem JPEG é recusado com mensagem clara (o nome do arquivo não conta).
    @ParameterizedTest(name = "{0} é recusado com 422 e nada é gravado")
    @MethodSource("tiposRecusados")
    void salvar_formatoNaoAceito_recusaENaoGrava(String nome, byte[] conteudo) {
        empresaExiste();

        assertThatThrownBy(() -> logoService.salvar(conteudo))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Formato de logo não aceito: envie uma imagem PNG ou JPEG");
        verify(empresaLogoRepository, never()).save(any());
    }

    @Test
    void salvar_comExatamente1MB_aceita() {
        empresaExiste();
        semLogoAnterior();

        logoService.salvar(ImagensDeTeste.comTamanho(ImagensDeTeste.png(100, 100), UM_MB));

        verify(empresaLogoRepository).save(any(EmpresaLogo.class));
    }

    @Test
    void salvar_com1MBMaisUmByte_recusaComAMensagemDoLimite() {
        empresaExiste();

        assertThatThrownBy(() -> logoService.salvar(ImagensDeTeste.comTamanho(ImagensDeTeste.png(100, 100), UM_MB + 1)))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("A logo pode ter no máximo 1 MB");
        verify(empresaLogoRepository, never()).save(any());
    }

    @Test
    void salvar_com2000x2000_aceita() {
        empresaExiste();
        semLogoAnterior();

        logoService.salvar(ImagensDeTeste.png(2000, 2000));

        verify(empresaLogoRepository).save(any(EmpresaLogo.class));
    }

    static Stream<Object[]> imagensGrandesDemais() {
        return Stream.of(
                new Object[]{ImagensDeTeste.png(2001, 10), "2001 x 10"},
                new Object[]{ImagensDeTeste.png(10, 2001), "10 x 2001"},
                new Object[]{ImagensDeTeste.jpeg(3000, 1500), "3000 x 1500"});
    }

    // Poucos bytes e muitos pixels: só o cabeçalho é lido, então a conferência não gasta memória.
    @ParameterizedTest
    @MethodSource("imagensGrandesDemais")
    void salvar_acimaDe2000Pixels_recusaDizendoOTamanhoEnviado(byte[] conteudo, String tamanho) {
        empresaExiste();

        assertThatThrownBy(() -> logoService.salvar(conteudo))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("A logo pode ter no máximo 2000 x 2000 pixels (a sua tem " + tamanho + ")");
        verify(empresaLogoRepository, never()).save(any());
    }

    // Assinatura de PNG correta, mas o resto não é imagem: não dá para ler o cabeçalho.
    @Test
    void salvar_assinaturaDePngComConteudoQuebrado_recusaComoIlegivel() {
        empresaExiste();
        byte[] quebrado = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4, 5, 6, 7, 8};

        assertThatThrownBy(() -> logoService.salvar(quebrado))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Não foi possível ler a imagem da logo: envie outro arquivo");
    }

    @Test
    void salvar_arquivoVazio_recusa() {
        empresaExiste();

        assertThatThrownBy(() -> logoService.salvar(new byte[0]))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Envie um arquivo de logo");
    }

    @Test
    void salvar_semEmpresaCadastrada_recusaPedindoOsDados() {
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> logoService.salvar(ImagensDeTeste.png(10, 10)))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessage("Cadastre os dados da empresa antes de enviar a logo");
        verify(empresaLogoRepository, never()).save(any());
    }

    @Test
    void salvar_quandoJaHaLogo_substituiSemCriarOutra() {
        empresaExiste();
        EmpresaLogo existente = new EmpresaLogo(Empresa.ID, ImagensDeTeste.jpeg(50, 50), "image/jpeg");
        when(empresaLogoRepository.findById(Empresa.ID)).thenReturn(Optional.of(existente));
        when(empresaLogoRepository.save(any(EmpresaLogo.class))).thenAnswer(i -> i.getArgument(0));
        byte[] nova = ImagensDeTeste.png(80, 40);

        logoService.salvar(nova);

        ArgumentCaptor<EmpresaLogo> gravada = ArgumentCaptor.forClass(EmpresaLogo.class);
        verify(empresaLogoRepository).save(gravada.capture());
        assertThat(gravada.getValue()).isSameAs(existente);
        assertThat(existente.getTipo()).isEqualTo("image/png");
        assertThat(existente.getConteudo()).isEqualTo(nova);
        assertThat(existente.getTamanho()).isEqualTo(nova.length);
    }

    @Test
    void buscar_comLogo_devolveALogo() {
        EmpresaLogo logo = new EmpresaLogo(Empresa.ID, ImagensDeTeste.png(10, 10), "image/png");
        when(empresaLogoRepository.findById(Empresa.ID)).thenReturn(Optional.of(logo));

        assertThat(logoService.buscar()).isSameAs(logo);
    }

    @Test
    void buscar_semLogo_responde404() {
        when(empresaLogoRepository.findById(Empresa.ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> logoService.buscar())
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("A empresa não tem logo");
    }

    @Test
    void remover_apagaALogoDaEmpresa() {
        logoService.remover();

        verify(empresaLogoRepository).deleteById(Empresa.ID);
    }

    @Test
    void tipoPelosBytes_naoSeEnganaComONomeOuOContentTypeDoCliente() {
        assertThat(EmpresaLogoService.tipoPelosBytes("<html>".getBytes(StandardCharsets.UTF_8))).isNull();
        assertThat(EmpresaLogoService.tipoPelosBytes(ImagensDeTeste.jpeg(5, 5))).isEqualTo("image/jpeg");
        assertThat(EmpresaLogoService.tipoPelosBytes(ImagensDeTeste.png(5, 5))).isEqualTo("image/png");
    }
}
