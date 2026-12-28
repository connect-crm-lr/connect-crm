package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaRequest;
import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.model.Empresa;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaLogoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

// Padrão Singleton: bean do Spring, uma única instância na aplicação.
@Service
public class EmpresaService {

    private final EmpresaRepository empresaRepository;
    private final EmpresaLogoRepository empresaLogoRepository;

    public EmpresaService(EmpresaRepository empresaRepository, EmpresaLogoRepository empresaLogoRepository) {
        this.empresaRepository = empresaRepository;
        this.empresaLogoRepository = empresaLogoRepository;
    }

    // Sem empresa cadastrada devolve a resposta vazia (nunca 404): a tela abre sem erro.
    @Transactional(readOnly = true)
    public EmpresaResponse obter() {
        return empresaRepository.findById(Empresa.ID)
                .map(empresa -> EmpresaResponse.de(empresa, dataDaLogo()))
                .orElseGet(EmpresaResponse::vazia);
    }

    /**
     * Grava os dados da empresa. Há uma só no sistema: na primeira vez cria, nas seguintes altera
     * a mesma linha (o banco só aceita a chave 1).
     */
    // Padrão Decorator: @Transactional faz o Spring envolver o método num proxy que abre e fecha a transação.
    @Transactional
    public EmpresaResponse salvar(EmpresaRequest request) {
        Empresa empresa = empresaRepository.findById(Empresa.ID).orElse(null);
        if (empresa == null) {
            empresa = new Empresa(request.nome(), request.cnpj(), request.telefone(), request.email(),
                    request.cidade(), request.uf());
        } else {
            empresa.atualizarDados(request.nome(), request.cnpj(), request.telefone(), request.email(),
                    request.cidade(), request.uf());
        }
        return EmpresaResponse.de(empresaRepository.save(empresa), dataDaLogo());
    }

    private LocalDateTime dataDaLogo() {
        return empresaLogoRepository.buscarAtualizadoEm(Empresa.ID).orElse(null);
    }
}
