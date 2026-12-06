package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.TecidoResponse;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.Tecido;
import br.com.lrrepresentacoes.connectcrm.model.TecidoFoto;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoFotoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@Service
public class TecidoFotoService {

    // Mesmo limite do banco (CHECK em tecido_foto.tamanho) e do multipart do application.yaml.
    static final int TAMANHO_MAXIMO = 2 * 1024 * 1024;

    static final String JPEG = "image/jpeg";
    static final String PNG = "image/png";
    static final String WEBP = "image/webp";

    private final TecidoRepository tecidoRepository;
    private final TecidoFotoRepository tecidoFotoRepository;

    public TecidoFotoService(TecidoRepository tecidoRepository, TecidoFotoRepository tecidoFotoRepository) {
        this.tecidoRepository = tecidoRepository;
        this.tecidoFotoRepository = tecidoFotoRepository;
    }

    /**
     * Guarda a foto do tecido e substitui a anterior, se houver. Só tecido ativo recebe foto (regra 6.5).
     * O tipo vem dos primeiros bytes do arquivo, e não do Content-Type nem do nome que o cliente
     * informou, que qualquer um consegue forjar.
     */
    // Padrão Decorator: @Transactional faz o Spring envolver o método num proxy que abre e fecha a transação.
    @Transactional
    public TecidoResponse salvar(Long idTecido, byte[] conteudo) {
        Tecido tecido = buscarTecido(idTecido);
        if (!tecido.isAtivo()) {
            throw new RegraNegocioException("O tecido está desativado: reative-o antes de enviar a foto");
        }
        if (conteudo == null || conteudo.length == 0) {
            throw new RegraNegocioException("Envie um arquivo de foto");
        }
        if (conteudo.length > TAMANHO_MAXIMO) {
            throw new RegraNegocioException("A foto pode ter no máximo 2 MB");
        }
        String tipo = tipoPelosBytes(conteudo);
        if (tipo == null) {
            throw new RegraNegocioException("Formato de foto não aceito: envie uma imagem JPEG, PNG ou WebP");
        }

        TecidoFoto foto = tecidoFotoRepository.findById(idTecido).orElse(null);
        if (foto == null) {
            foto = new TecidoFoto(idTecido, conteudo, tipo);
        } else {
            foto.substituir(conteudo, tipo);
        }
        TecidoFoto salva = tecidoFotoRepository.save(foto);
        return TecidoResponse.de(tecido, salva.getAtualizadoEm());
    }

    @Transactional(readOnly = true)
    public TecidoFoto buscar(Long idTecido) {
        return tecidoFotoRepository.findById(idTecido)
                .orElseThrow(() -> new RecursoNaoEncontradoException("O tecido não tem foto"));
    }

    // Tirar a foto de quem não tem é um não-fazer: o resultado final (sem foto) é o que a pessoa pediu.
    @Transactional
    public void remover(Long idTecido) {
        buscarTecido(idTecido);
        tecidoFotoRepository.deleteById(idTecido);
    }

    // Assinaturas de arquivo: JPEG começa com FF D8 FF, PNG com 89 50 4E 47 e WebP com "RIFF" + 4 bytes + "WEBP".
    static String tipoPelosBytes(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return JPEG;
        }
        if (b.length >= 4 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return PNG;
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return WEBP;
        }
        return null;
    }

    private Tecido buscarTecido(Long idTecido) {
        return tecidoRepository.findById(idTecido)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Tecido não encontrado"));
    }
}
