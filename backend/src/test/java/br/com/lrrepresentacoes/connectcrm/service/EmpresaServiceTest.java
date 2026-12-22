package br.com.lrrepresentacoes.connectcrm.service;

import br.com.lrrepresentacoes.connectcrm.dto.EmpresaRequest;
import br.com.lrrepresentacoes.connectcrm.dto.EmpresaResponse;
import br.com.lrrepresentacoes.connectcrm.model.Empresa;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaLogoRepository;
import br.com.lrrepresentacoes.connectcrm.repository.EmpresaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmpresaServiceTest {

    @Mock
    private EmpresaRepository empresaRepository;

    @Mock
    private EmpresaLogoRepository empresaLogoRepository;

    @InjectMocks
    private EmpresaService empresaService;

    private static EmpresaRequest request(String nome) {
        return new EmpresaRequest(nome, "12345678000199", "5562999998888", "contato@exemplo.com.br", "Goiânia", "GO");
    }

    // Critério de aceite: sem empresa cadastrada, a resposta é previsível (todos os campos nulos), nunca 404.
    @Test
    void obter_semEmpresaCadastrada_devolveRespostaVazia() {
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.empty());

        EmpresaResponse resposta = empresaService.obter();

        assertThat(resposta).isEqualTo(EmpresaResponse.vazia());
        assertThat(resposta.nome()).isNull();
        assertThat(resposta.logoAtualizadaEm()).isNull();
    }

    @Test
    void obter_comEmpresaELogo_trazOsDadosEADataDaLogo() {
        LocalDateTime dataDaLogo = LocalDateTime.of(2026, 12, 21, 10, 30, 15);
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.of(
                new Empresa("Empresa Exemplo", "12345678000199", "5562999998888", null, "Goiânia", "GO")));
        when(empresaLogoRepository.buscarAtualizadoEm(Empresa.ID)).thenReturn(Optional.of(dataDaLogo));

        EmpresaResponse resposta = empresaService.obter();

        assertThat(resposta.nome()).isEqualTo("Empresa Exemplo");
        assertThat(resposta.cnpj()).isEqualTo("12345678000199");
        assertThat(resposta.uf()).isEqualTo("GO");
        assertThat(resposta.logoAtualizadaEm()).isEqualTo(dataDaLogo);
    }

    @Test
    void obter_semLogo_logoAtualizadaEmFicaNula() {
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.of(
                new Empresa("Empresa Exemplo", null, null, null, null, null)));
        when(empresaLogoRepository.buscarAtualizadoEm(Empresa.ID)).thenReturn(Optional.empty());

        assertThat(empresaService.obter().logoAtualizadaEm()).isNull();
    }

    @Test
    void salvar_primeiraVez_criaAEmpresaComAChaveUnica() {
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.empty());
        when(empresaRepository.save(any(Empresa.class))).thenAnswer(i -> i.getArgument(0));

        EmpresaResponse resposta = empresaService.salvar(request("Empresa Exemplo"));

        ArgumentCaptor<Empresa> gravada = ArgumentCaptor.forClass(Empresa.class);
        verify(empresaRepository).save(gravada.capture());
        assertThat(gravada.getValue().getId()).isEqualTo(Empresa.ID);
        assertThat(gravada.getValue().getNome()).isEqualTo("Empresa Exemplo");
        assertThat(resposta.nome()).isEqualTo("Empresa Exemplo");
        assertThat(resposta.telefone()).isEqualTo("5562999998888");
    }

    // Critério de aceite: salvar duas vezes altera a mesma linha, nunca cria outra.
    @Test
    void salvar_quandoJaExiste_alteraAMesmaEmpresaETrocaTodosOsCampos() {
        Empresa existente = new Empresa("Nome Antigo", "12345678000199", "5562999998888", "a@exemplo.com.br",
                "Goiânia", "GO");
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.of(existente));
        when(empresaRepository.save(any(Empresa.class))).thenAnswer(i -> i.getArgument(0));

        // Só o nome vem preenchido: o resto fica vazio (o PUT troca tudo).
        EmpresaResponse resposta = empresaService.salvar(
                new EmpresaRequest("Nome Novo", null, null, null, null, null));

        ArgumentCaptor<Empresa> gravada = ArgumentCaptor.forClass(Empresa.class);
        verify(empresaRepository).save(gravada.capture());
        assertThat(gravada.getValue()).isSameAs(existente);
        assertThat(existente.getNome()).isEqualTo("Nome Novo");
        assertThat(existente.getCnpj()).isNull();
        assertThat(existente.getTelefone()).isNull();
        assertThat(existente.getUf()).isNull();
        assertThat(resposta.nome()).isEqualTo("Nome Novo");
    }

    @Test
    void salvar_devolveADataDaLogoJaEnviada() {
        LocalDateTime dataDaLogo = LocalDateTime.of(2026, 12, 21, 9, 0);
        when(empresaRepository.findById(Empresa.ID)).thenReturn(Optional.empty());
        when(empresaRepository.save(any(Empresa.class))).thenAnswer(i -> i.getArgument(0));
        when(empresaLogoRepository.buscarAtualizadoEm(Empresa.ID)).thenReturn(Optional.of(dataDaLogo));

        assertThat(empresaService.salvar(request("Empresa Exemplo")).logoAtualizadaEm()).isEqualTo(dataDaLogo);
    }
}
