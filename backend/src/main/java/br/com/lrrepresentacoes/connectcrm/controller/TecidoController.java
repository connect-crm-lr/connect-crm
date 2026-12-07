package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.dto.TecidoRequest;
import br.com.lrrepresentacoes.connectcrm.dto.TecidoResponse;
import br.com.lrrepresentacoes.connectcrm.model.TecidoFoto;
import br.com.lrrepresentacoes.connectcrm.service.TecidoFotoService;
import br.com.lrrepresentacoes.connectcrm.service.TecidoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/tecidos")
public class TecidoController {

    private final TecidoService tecidoService;
    private final TecidoFotoService tecidoFotoService;

    public TecidoController(TecidoService tecidoService, TecidoFotoService tecidoFotoService) {
        this.tecidoService = tecidoService;
        this.tecidoFotoService = tecidoFotoService;
    }

    @GetMapping
    public List<TecidoResponse> listar(@RequestParam(required = false) String busca,
                                       @RequestParam(name = "inativos", defaultValue = "false") boolean incluirInativos) {
        return tecidoService.listar(busca, incluirInativos);
    }

    @GetMapping("/{id}")
    public TecidoResponse buscarPorId(@PathVariable Long id) {
        return tecidoService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TecidoResponse criar(@RequestBody @Valid TecidoRequest request) {
        return tecidoService.criar(request);
    }

    @PutMapping("/{id}")
    public TecidoResponse atualizar(@PathVariable Long id, @RequestBody @Valid TecidoRequest request) {
        return tecidoService.atualizar(id, request);
    }

    // Não existe DELETE do tecido: o "Excluir" da tela desativa o tecido (regra 6.5). O DELETE abaixo é só da foto.
    @PatchMapping("/{id}/desativar")
    public TecidoResponse desativar(@PathVariable Long id) {
        return tecidoService.desativar(id);
    }

    @PatchMapping("/{id}/reativar")
    public TecidoResponse reativar(@PathVariable Long id) {
        return tecidoService.reativar(id);
    }

    // Upload da foto: multipart com o arquivo no campo "arquivo". Devolve o tecido com a nova fotoAtualizadaEm.
    @PostMapping(path = "/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public TecidoResponse enviarFoto(@PathVariable Long id, @RequestParam("arquivo") MultipartFile arquivo)
            throws IOException {
        return tecidoFotoService.salvar(id, arquivo.getBytes());
    }

    // Rota pública (SecurityConfig): o <img> do navegador não manda o token. O cache longo é seguro porque
    // o front acrescenta ?v=<fotoAtualizadaEm> na URL, que muda a cada troca de foto.
    @GetMapping("/{id}/foto")
    public ResponseEntity<byte[]> foto(@PathVariable Long id) {
        TecidoFoto foto = tecidoFotoService.buscar(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.getTipo()))
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .body(foto.getConteudo());
    }

    @DeleteMapping("/{id}/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerFoto(@PathVariable Long id) {
        tecidoFotoService.remover(id);
    }
}
