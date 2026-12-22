package br.com.lrrepresentacoes.connectcrm.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class IpDoClienteTest {

    private static MockHttpServletRequest requisicao(String enderecoDaConexao) {
        MockHttpServletRequest requisicao = new MockHttpServletRequest();
        requisicao.setRemoteAddr(enderecoDaConexao);
        return requisicao;
    }

    // Padrão (sem cabeçalho configurado): só vale o endereço da conexão. Cabeçalho forjado não muda nada.
    @Test
    void semCabecalhoConfigurado_ignoraTodosOsCabecalhos() {
        IpDoCliente ip = new IpDoCliente("");
        MockHttpServletRequest requisicao = requisicao("10.0.0.5");
        requisicao.addHeader("X-Forwarded-For", "9.9.9.9, 8.8.8.8");
        requisicao.addHeader("X-Real-IP", "9.9.9.9");
        requisicao.addHeader("CF-Connecting-IP", "9.9.9.9");
        requisicao.addHeader("True-Client-IP", "9.9.9.9");

        assertThat(ip.de(requisicao)).isEqualTo("10.0.0.5");
    }

    @Test
    void comCabecalhoConfigurado_usaOIpDele() {
        IpDoCliente ip = new IpDoCliente("CF-Connecting-IP");
        MockHttpServletRequest requisicao = requisicao("10.0.0.5");
        requisicao.addHeader("CF-Connecting-IP", " 203.0.113.7 ");
        requisicao.addHeader("X-Forwarded-For", "9.9.9.9");   // o configurado é o único lido

        assertThat(ip.de(requisicao)).isEqualTo("203.0.113.7");
    }

    @Test
    void ipv6_ficaEmMinusculas() {
        IpDoCliente ip = new IpDoCliente("CF-Connecting-IP");
        MockHttpServletRequest requisicao = requisicao("10.0.0.5");
        requisicao.addHeader("CF-Connecting-IP", "2001:DB8::1");

        assertThat(ip.de(requisicao)).isEqualTo("2001:db8::1");
    }

    @Test
    void cabecalhoAusenteOuQueNaoEIp_voltaParaOEnderecoDaConexao() {
        IpDoCliente ip = new IpDoCliente("CF-Connecting-IP");

        assertThat(ip.de(requisicao("10.0.0.5"))).isEqualTo("10.0.0.5");
        for (String invalido : new String[]{"abc", "999.1.1.1", "1.2.3", "1.2.3.4, 5.6.7.8", "localhost",
                "<script>", "a".repeat(500), ":", ""}) {
            MockHttpServletRequest requisicao = requisicao("10.0.0.5");
            requisicao.addHeader("CF-Connecting-IP", invalido);
            assertThat(ip.de(requisicao)).as(invalido).isEqualTo("10.0.0.5");
        }
    }
}
