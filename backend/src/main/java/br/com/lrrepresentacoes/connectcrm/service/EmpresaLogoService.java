package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.Empresa;
import br.com.lrrepresentacoes.connectcrm.model.EmpresaLogo;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaLogoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;

// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@Service
public class EmpresaLogoService {

    // Mesmo limite do banco (CHECK em empresa_logo.tamanho). O multipart do application.yaml é maior (2 MB),
    // por causa da foto do tecido, então este limite é conferido aqui.
    static final int TAMANHO_MAXIMO = 1024 * 1024;
    // Lado máximo em pixels: o gerador de PDF carrega a imagem inteira na memória.
    static final int LADO_MAXIMO = 2000;
    static final String JPEG = "image/jpeg";
    static final String PNG = "image/png";

    private final EmpresaRepository empresaRepository;
    private final EmpresaLogoRepository empresaLogoRepository;

    public EmpresaLogoService(EmpresaRepository empresaRepository, EmpresaLogoRepository empresaLogoRepository) {
        this.empresaRepository = empresaRepository;
        this.empresaLogoRepository = empresaLogoRepository;
    }

    /**
     * Guarda a logo e substitui a anterior, se houver. O tipo vem dos primeiros bytes do arquivo, e não do
     * Content-Type nem do nome que o cliente informou, que qualquer um consegue forjar. Só PNG e JPEG:
     * o gerador de PDF não lê WebP. A imagem não é reprocessada: vai para o banco como chegou.
     */
    // Padrão Decorator: @Transactional faz o Spring envolver o método num proxy que abre e fecha a transação.
    @Transactional
    public EmpresaResponse salvar(byte[] conteudo) {
        Empresa empresa = empresaRepository.findById(Empresa.ID)
                .orElseThrow(() -> new RegraNegocioException("Cadastre os dados da empresa antes de enviar a logo"));
        if (conteudo == null || conteudo.length == 0) {
            throw new RegraNegocioException("Envie um arquivo de logo");
        }
        if (conteudo.length > TAMANHO_MAXIMO) {
            throw new RegraNegocioException("A logo pode ter no máximo 1 MB");
        }
        String tipo = tipoPelosBytes(conteudo);
        if (tipo == null) {
            throw new RegraNegocioException("Formato de logo não aceito: envie uma imagem PNG ou JPEG");
        }
        conferirDimensoes(conteudo);

        EmpresaLogo logo = empresaLogoRepository.findById(Empresa.ID).orElse(null);
        if (logo == null) {
            logo = new EmpresaLogo(Empresa.ID, conteudo, tipo);
        } else {
            logo.substituir(conteudo, tipo);
        }
        EmpresaLogo salva = empresaLogoRepository.save(logo);
        return EmpresaResponse.de(empresa, salva.getAtualizadoEm());
    }

    @Transactional(readOnly = true)
    public EmpresaLogo buscar() {
        return empresaLogoRepository.findById(Empresa.ID)
                .orElseThrow(() -> new RecursoNaoEncontradoException("A empresa não tem logo"));
    }

    // Tirar a logo de quem não tem (ou sem empresa) é um não-fazer: o resultado final é o que a pessoa pediu.
    @Transactional
    public void remover() {
        empresaLogoRepository.deleteById(Empresa.ID);
    }

    // Assinaturas de arquivo: JPEG começa com FF D8 FF e PNG com 89 50 4E 47.
    static String tipoPelosBytes(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return JPEG;
        }
        if (b.length >= 4 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return PNG;
        }
        return null;
    }

    // Lê só o cabeçalho da imagem (largura e altura), sem decodificar os pixels: uma imagem pequena em
    // bytes mas gigante em pixels não consome memória. MemoryCache evita arquivo temporário no disco.
    private static void conferirDimensoes(byte[] conteudo) {
        int largura;
        int altura;
        try (ImageInputStream entrada = new MemoryCacheImageInputStream(new ByteArrayInputStream(conteudo))) {
            // Padrão Iterator: percorre os leitores de imagem que aceitam o arquivo (usa o primeiro).
            Iterator<ImageReader> leitores = ImageIO.getImageReaders(entrada);
            if (!leitores.hasNext()) {
                throw ilegivel();
            }
            ImageReader leitor = leitores.next();
            try {
                leitor.setInput(entrada);
                largura = leitor.getWidth(0);
                altura = leitor.getHeight(0);
            } finally {
                leitor.dispose();
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof RegraNegocioException regra) {
                throw regra;
            }
            throw ilegivel();
        }
        if (largura > LADO_MAXIMO || altura > LADO_MAXIMO) {
            throw new RegraNegocioException("A logo pode ter no máximo " + LADO_MAXIMO + " x " + LADO_MAXIMO
                    + " pixels (a sua tem " + largura + " x " + altura + ")");
        }
    }

    private static RegraNegocioException ilegivel() {
        return new RegraNegocioException("Não foi possível ler a imagem da logo: envie outro arquivo");
    }
}
