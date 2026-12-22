package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaRequest;
import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.model.EmpresaLogo;
import br.com.lrrepresentacoes.connectcrm.service.EmpresaLogoService;
import br.com.lrrepresentacoes.connectcrm.service.EmpresaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@RestController
@RequestMapping("/empresa")
public class EmpresaController {

    private final EmpresaService empresaService;
    private final EmpresaLogoService empresaLogoService;

    public EmpresaController(EmpresaService empresaService, EmpresaLogoService empresaLogoService) {
        this.empresaService = empresaService;
        this.empresaLogoService = empresaLogoService;
    }

    @GetMapping
    public EmpresaResponse obter() {
        return empresaService.obter();
    }

    // Cria os dados na primeira vez e altera a mesma linha nas seguintes: só existe uma empresa.
    @PutMapping
    public EmpresaResponse salvar(@RequestBody @Valid EmpresaRequest request) {
        return empresaService.salvar(request);
    }

    // Upload da logo: multipart com o arquivo no campo "arquivo". Devolve a empresa com o novo logoAtualizadaEm.
    @PostMapping(path = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public EmpresaResponse enviarLogo(@RequestParam("arquivo") MultipartFile arquivo) throws IOException {
        return empresaLogoService.salvar(arquivo.getBytes());
    }

    // Exige login como as outras rotas: a tela busca a imagem com o token. "private, no-cache" impede que um
    // cache compartilhado guarde a imagem e faz o navegador conferir se a logo mudou.
    @GetMapping("/logo")
    public ResponseEntity<byte[]> logo() {
        EmpresaLogo logo = empresaLogoService.buscar();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(logo.getTipo()))
                .header(HttpHeaders.CACHE_CONTROL, "private, no-cache")
                .body(logo.getConteudo());
    }

    @DeleteMapping("/logo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerLogo() {
        empresaLogoService.remover();
    }
}
