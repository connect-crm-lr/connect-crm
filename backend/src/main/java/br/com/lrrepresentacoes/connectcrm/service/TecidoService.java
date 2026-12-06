package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.TecidoRequest;
import br.com.lrrepresentacoes.connectcrm.dto.TecidoResponse;
import br.com.lrrepresentacoes.connectcrm.exception.RecursoNaoEncontradoException;
import br.com.lrrepresentacoes.connectcrm.exception.RegraNegocioException;
import br.com.lrrepresentacoes.connectcrm.model.Tecido;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoFotoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.TecidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@Service
public class TecidoService {

    private final TecidoRepository tecidoRepository;
    private final TecidoFotoRepository tecidoFotoRepository;

    public TecidoService(TecidoRepository tecidoRepository, TecidoFotoRepository tecidoFotoRepository) {
        this.tecidoRepository = tecidoRepository;
        this.tecidoFotoRepository = tecidoFotoRepository;
    }

    /**
     * Lista o catálogo em ordem de nome. Sem "incluirInativos", mostra só os ativos (regra 6.5).
     * A busca procura o texto no nome ou na composição, sem diferenciar maiúsculas (RF-015).
     */
    @Transactional(readOnly = true)
    public List<TecidoResponse> listar(String busca, boolean incluirInativos) {
        List<Tecido> tecidos;
        if (busca == null || busca.isBlank()) {
            tecidos = incluirInativos
                    ? tecidoRepository.findAllByOrderByNomeAsc()
                    : tecidoRepository.findByAtivoTrueOrderByNomeAsc();
        } else {
            String padrao = "%" + escaparLike(busca.trim().toLowerCase(Locale.ROOT)) + "%";
            tecidos = tecidoRepository.buscar(padrao, incluirInativos);
        }
        // Uma consulta só traz a data da foto de todos os tecidos da lista, sem carregar os bytes.
        Map<Long, LocalDateTime> fotos = fotosAtualizadasEm(tecidos);
        // Padrão Iterator: stream() percorre a lista convertendo cada tecido.
        return tecidos.stream().map(t -> TecidoResponse.de(t, fotos.get(t.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public TecidoResponse buscarPorId(Long id) {
        return resposta(buscar(id));
    }

    @Transactional
    public TecidoResponse criar(TecidoRequest request) {
        Tecido tecido = new Tecido(
                request.nome().trim(),
                textoOpcional(request.composicao()),
                request.gramatura(),
                request.largura(),
                request.precoMetro(),
                fotoUrlValidada(request.fotoUrl()));
        return resposta(tecidoRepository.save(tecido));
    }

    /**
     * Alterar o preço não muda pedidos antigos: cada item do pedido guarda o
     * preco_metro do momento da venda (regra 6.2).
     */
    @Transactional
    public TecidoResponse atualizar(Long id, TecidoRequest request) {
        Tecido tecido = buscar(id);
        tecido.atualizar(
                request.nome().trim(),
                textoOpcional(request.composicao()),
                request.gramatura(),
                request.largura(),
                request.precoMetro(),
                fotoUrlValidada(request.fotoUrl()));
        return resposta(tecido);
    }

    /**
     * Tecido nunca é apagado (regra 6.5). Desativado, ele sai do catálogo e da tela
     * Estoque, e não pode ser vendido nem receber entrada de estoque.
     */
    @Transactional
    public TecidoResponse desativar(Long id) {
        Tecido tecido = buscar(id);
        if (!tecido.isAtivo()) {
            throw new RegraNegocioException("O tecido já está desativado");
        }
        tecido.desativar();
        return resposta(tecido);
    }

    // Reativação de tecido: RF-023 (regra 6.5).
    @Transactional
    public TecidoResponse reativar(Long id) {
        Tecido tecido = buscar(id);
        if (tecido.isAtivo()) {
            throw new RegraNegocioException("O tecido já está ativo");
        }
        tecido.reativar();
        return resposta(tecido);
    }

    private Tecido buscar(Long id) {
        return tecidoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Tecido não encontrado"));
    }

    private TecidoResponse resposta(Tecido tecido) {
        return TecidoResponse.de(tecido, tecidoFotoRepository.buscarAtualizadoEm(tecido.getId()).orElse(null));
    }

    private Map<Long, LocalDateTime> fotosAtualizadasEm(List<Tecido> tecidos) {
        if (tecidos.isEmpty()) {
            return Map.of();
        }
        List<Long> ids = tecidos.stream().map(Tecido::getId).toList();
        return tecidoFotoRepository.buscarAtualizacoes(ids).stream()
                .collect(Collectors.toMap(TecidoFotoRepository.Atualizacao::getIdTecido,
                        TecidoFotoRepository.Atualizacao::getAtualizadoEm));
    }

    // No LIKE, '%' e '_' são curingas, e a composição costuma ter '%' ("100% Linho"): o texto é
    // escapado para ser procurado literalmente. A barra vem primeiro, por ser o caractere de escape.
    static String escaparLike(String texto) {
        return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    // A URL da foto é um endereço externo; o arquivo enviado fica em tecido_foto (TecidoFotoService). Só aceita
    // URL http/https com host, para o card do catálogo conseguir exibir a imagem. Em branco = sem endereço.
    static String fotoUrlValidada(String fotoUrl) {
        String url = textoOpcional(fotoUrl);
        if (url == null) {
            return null;
        }
        try {
            URI uri = new URI(url);
            String esquema = uri.getScheme();
            boolean webValida = esquema != null
                    && (esquema.equalsIgnoreCase("http") || esquema.equalsIgnoreCase("https"))
                    && uri.getHost() != null;
            if (webValida) {
                return url;
            }
        } catch (URISyntaxException e) {
            // Cai na mensagem de URL inválida abaixo.
        }
        throw new RegraNegocioException(
                "A URL da foto é inválida: informe um endereço que comece com http:// ou https://");
    }

    // Campo opcional enviado em branco é gravado como null, e não como texto vazio.
    private static String textoOpcional(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}
