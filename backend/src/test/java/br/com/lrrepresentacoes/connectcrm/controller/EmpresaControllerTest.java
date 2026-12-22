package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaRequest;
import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.exception.GlobalExceptionHandler;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.Empresa;
import br.com.lrrepresentacoes.connectcrm.model.EmpresaLogo;
import br.com.lrrepresentacoes.connectcrm.service.EmpresaLogoService;
import br.com.lrrepresentacoes.connectcrm.service.EmpresaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Rotas /empresa passando pelo Spring MVC (JSON, multipart, cabeçalhos e GlobalExceptionHandler). */
@ExtendWith(MockitoExtension.class)
class EmpresaControllerTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    @Mock
    private EmpresaService empresaService;

    @Mock
    private EmpresaLogoService empresaLogoService;

    private MockMvc mockMvc;

    @BeforeEach
    void configurar() {
        mockMvc = MockMvcBuilders.standaloneSetup(new EmpresaController(empresaService, empresaLogoService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private static EmpresaResponse completa() {
        return new EmpresaResponse("Empresa Exemplo", "12345678000199", "5562999998888", "contato@exemplo.com.br",
                "Goiânia", "GO", LocalDateTime.of(2026, 12, 21, 10, 30, 15));
    }

    @Test
    void obter_semEmpresa_responde200ComTodosOsCamposNulos() throws Exception {
        when(empresaService.obter()).thenReturn(EmpresaResponse.vazia());

        mockMvc.perform(get("/empresa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value((Object) null))
                .andExpect(jsonPath("$.cnpj").value((Object) null))
                .andExpect(jsonPath("$.telefone").value((Object) null))
                .andExpect(jsonPath("$.email").value((Object) null))
                .andExpect(jsonPath("$.cidade").value((Object) null))
                .andExpect(jsonPath("$.uf").value((Object) null))
                .andExpect(jsonPath("$.logoAtualizadaEm").value((Object) null));
    }

    @Test
    void obter_comEmpresa_devolveOsSeteCampos() throws Exception {
        when(empresaService.obter()).thenReturn(completa());

        mockMvc.perform(get("/empresa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Empresa Exemplo"))
                .andExpect(jsonPath("$.cnpj").value("12345678000199"))
                .andExpect(jsonPath("$.telefone").value("5562999998888"))
                .andExpect(jsonPath("$.email").value("contato@exemplo.com.br"))
                .andExpect(jsonPath("$.cidade").value("Goiânia"))
                .andExpect(jsonPath("$.uf").value("GO"))
                .andExpect(jsonPath("$.logoAtualizadaEm").value("2026-12-21T10:30:15"));
    }

    @Test
    void salvar_tiraAMascaraEDevolveAEmpresa() throws Exception {
        when(empresaService.salvar(any(EmpresaRequest.class))).thenReturn(completa());

        mockMvc.perform(put("/empresa").contentType(MediaType.APPLICATION_JSON).content("""
                        {"nome": "Empresa Exemplo", "cnpj": "12.345.678/0001-99",
                         "telefone": "+55 (62) 99999-8888", "uf": "go"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Empresa Exemplo"));

        ArgumentCaptor<EmpresaRequest> enviado = ArgumentCaptor.forClass(EmpresaRequest.class);
        verify(empresaService).salvar(enviado.capture());
        assertThat(enviado.getValue().cnpj()).isEqualTo("12345678000199");
        assertThat(enviado.getValue().telefone()).isEqualTo("5562999998888");
        assertThat(enviado.getValue().uf()).isEqualTo("GO");
    }

    // Telefone sem o DDI 55 é recusado, no mesmo padrão do cliente.
    @Test
    void salvar_telefoneSemDdi_responde400() throws Exception {
        mockMvc.perform(put("/empresa").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\": \"Empresa Exemplo\", \"telefone\": \"(62) 99999-8888\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos[0].campo").value("telefone"));
        verifyNoInteractions(empresaService);
    }

    @Test
    void salvar_semNome_responde400ComAMensagemDoCampo() throws Exception {
        mockMvc.perform(put("/empresa").contentType(MediaType.APPLICATION_JSON).content("{\"cnpj\": \"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.campos[?(@.campo=='nome')].mensagem").value("O nome é obrigatório"))
                .andExpect(jsonPath("$.campos[?(@.campo=='cnpj')].mensagem").value("O CNPJ deve ter 14 dígitos"));
        verifyNoInteractions(empresaService);
    }

    @Test
    void salvar_corpoVazio_responde400() throws Exception {
        mockMvc.perform(put("/empresa").contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
    }

    @Test
    void enviarLogo_multipartComArquivo_repassaOsBytesEDevolveAEmpresa() throws Exception {
        when(empresaLogoService.salvar(any(byte[].class))).thenReturn(completa());

        mockMvc.perform(multipart("/empresa/logo").file(new MockMultipartFile("arquivo", "logo.png", "image/png", PNG)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoAtualizadaEm").value("2026-12-21T10:30:15"));

        verify(empresaLogoService).salvar(PNG);
    }

    @Test
    void enviarLogo_semOCampoArquivo_responde400() throws Exception {
        mockMvc.perform(multipart("/empresa/logo").file(new MockMultipartFile("outro", "x.png", "image/png", PNG)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Envie o arquivo no campo 'arquivo'"));
        verifyNoInteractions(empresaLogoService);
    }

    @Test
    void enviarLogo_recusadaPeloService_responde422ComAMensagem() throws Exception {
        when(empresaLogoService.salvar(any(byte[].class)))
                .thenThrow(new RegraNegocioException("Formato de logo não aceito: envie uma imagem PNG ou JPEG"));

        mockMvc.perform(multipart("/empresa/logo").file(new MockMultipartFile("arquivo", "x.jpg", "image/jpeg", PNG)))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("Formato de logo não aceito: envie uma imagem PNG ou JPEG"));
    }

    // Acima do limite do multipart (2 MB) o arquivo nem chega ao service: a mensagem é a da logo (1 MB).
    @Test
    void enviarLogo_acimaDoLimiteDoMultipart_respondeComOLimiteDaLogo() throws Exception {
        when(empresaLogoService.salvar(any(byte[].class))).thenThrow(new MaxUploadSizeExceededException(2L * 1024 * 1024));

        mockMvc.perform(multipart("/empresa/logo").file(new MockMultipartFile("arquivo", "g.png", "image/png", PNG)))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.mensagem").value("A logo pode ter no máximo 1 MB"));
    }

    @Test
    void buscarLogo_devolveOsBytesComOTipoESemCachePublico() throws Exception {
        when(empresaLogoService.buscar()).thenReturn(new EmpresaLogo(Empresa.ID, PNG, "image/png"));

        mockMvc.perform(get("/empresa/logo"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("Cache-Control", "private, no-cache"))
                .andExpect(content().bytes(PNG));
    }

    @Test
    void buscarLogo_semLogo_responde404() throws Exception {
        when(empresaLogoService.buscar()).thenThrow(new RecursoNaoEncontradoException("A empresa não tem logo"));

        mockMvc.perform(get("/empresa/logo"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem").value("A empresa não tem logo"));
    }

    @Test
    void removerLogo_responde204SemCorpo() throws Exception {
        mockMvc.perform(delete("/empresa/logo"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(empresaLogoService).remover();
    }
}
