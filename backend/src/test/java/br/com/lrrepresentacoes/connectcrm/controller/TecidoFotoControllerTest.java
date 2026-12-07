package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.dto.TecidoResponse;
import br.com.lrrepresentacoes.connectcrm.exception.GlobalExceptionHandler;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.TecidoFoto;
import br.com.lrrepresentacoes.connectcrm.service.TecidoFotoService;
import br.com.lrrepresentacoes.connectcrm.service.TecidoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testa as rotas da foto do tecido passando pelo Spring MVC (multipart, cabeçalhos e GlobalExceptionHandler).
 * O service é simulado; a segurança (token) é testada em TecidoFotoIntegrationTest.
 */
@ExtendWith(MockitoExtension.class)
class TecidoFotoControllerTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    @Mock
    private TecidoService tecidoService;

    @Mock
    private TecidoFotoService tecidoFotoService;

    private MockMvc mockMvc;

    @BeforeEach
    void configurar() {
        mockMvc = MockMvcBuilders.standaloneSetup(new TecidoController(tecidoService, tecidoFotoService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private static TecidoResponse tecidoComFoto() {
        return new TecidoResponse(1L, "Viscose", null, null, null, new BigDecimal("29.90"), null,
                LocalDateTime.of(2026, 12, 6, 10, 30, 15), true);
    }

    @Test
    void enviarFoto_multipartComArquivo_repassaOsBytesEDevolveOTecido() throws Exception {
        when(tecidoFotoService.salvar(eq(1L), any(byte[].class))).thenReturn(tecidoComFoto());

        mockMvc.perform(multipart("/tecidos/1/foto")
                        .file(new MockMultipartFile("arquivo", "tecido.png", "image/png", PNG)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.fotoAtualizadaEm").value("2026-12-06T10:30:15"));

        verify(tecidoFotoService).salvar(1L, PNG);
    }

    @Test
    void enviarFoto_semOCampoArquivo_responde400ComAMensagem() throws Exception {
        mockMvc.perform(multipart("/tecidos/1/foto")
                        .file(new MockMultipartFile("outro", "x.png", "image/png", PNG)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Envie o arquivo no campo 'arquivo'"));
        verifyNoInteractions(tecidoFotoService);
    }

    @Test
    void enviarFoto_formatoNaoAceito_responde422ComAMensagemDoService() throws Exception {
        when(tecidoFotoService.salvar(eq(1L), any(byte[].class)))
                .thenThrow(new RegraNegocioException("Formato de foto não aceito: envie uma imagem JPEG, PNG ou WebP"));

        mockMvc.perform(multipart("/tecidos/1/foto")
                        .file(new MockMultipartFile("arquivo", "x.gif", "image/gif", "GIF89a".getBytes())))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("Formato de foto não aceito: envie uma imagem JPEG, PNG ou WebP"));
    }

    // O limite do multipart é aplicado pelo servidor, antes do controller: o handler dá a resposta padrão.
    @Test
    void enviarFoto_acimaDoLimiteDoMultipart_responde422ComAMensagemDos2MB() throws Exception {
        when(tecidoFotoService.salvar(eq(1L), any(byte[].class)))
                .thenThrow(new MaxUploadSizeExceededException(2L * 1024 * 1024));

        mockMvc.perform(multipart("/tecidos/1/foto")
                        .file(new MockMultipartFile("arquivo", "grande.jpg", "image/jpeg", PNG)))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.status").value(422))
                .andExpect(jsonPath("$.mensagem").value("A foto pode ter no máximo 2 MB"));
    }

    @Test
    void buscarFoto_devolveOsBytesComOTipoEOCacheDeUmDia() throws Exception {
        when(tecidoFotoService.buscar(1L)).thenReturn(new TecidoFoto(1L, PNG, "image/png"));

        mockMvc.perform(get("/tecidos/1/foto"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("Cache-Control", "public, max-age=86400"))
                .andExpect(content().bytes(PNG));
    }

    @Test
    void buscarFoto_semFoto_responde404() throws Exception {
        when(tecidoFotoService.buscar(2L)).thenThrow(new RecursoNaoEncontradoException("O tecido não tem foto"));

        mockMvc.perform(get("/tecidos/2/foto"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").value("O tecido não tem foto"));
    }

    @Test
    void removerFoto_responde204SemCorpo() throws Exception {
        mockMvc.perform(delete("/tecidos/1/foto"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(tecidoFotoService).remover(1L);
    }

    @Test
    void removerFoto_tecidoInexistente_responde404() throws Exception {
        org.mockito.Mockito.doThrow(new RecursoNaoEncontradoException("Tecido não encontrado"))
                .when(tecidoFotoService).remover(9L);

        mockMvc.perform(delete("/tecidos/9/foto"))
                .andExpect(status().isNotFound());
    }
}
