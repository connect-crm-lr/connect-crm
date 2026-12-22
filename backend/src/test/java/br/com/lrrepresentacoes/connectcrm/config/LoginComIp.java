package br.com.lrrepresentacoes.connectcrm.config;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Chamadas de login de um IP escolhido, para os testes do limite de tentativas. */
final class LoginComIp {

    // Usuário inicial da V2, com a senha só de desenvolvimento.
    static final String EMAIL = "revendedor@lrrepresentacoes.com.br";
    static final String SENHA_CERTA = "Trocar@123";

    private LoginComIp() {
    }

    static RequestPostProcessor vindoDe(String ip) {
        return requisicao -> {
            requisicao.setRemoteAddr(ip);
            return requisicao;
        };
    }

    // A mesma origem, com mais um cabeçalho na requisição.
    static RequestPostProcessor comCabecalho(RequestPostProcessor origem, String cabecalho, String valor) {
        return requisicao -> {
            origem.postProcessRequest(requisicao);
            requisicao.addHeader(cabecalho, valor);
            return requisicao;
        };
    }

    static ResultActions entrar(MockMvc mockMvc, String ip, String email, String senha) throws Exception {
        return entrar(mockMvc, vindoDe(ip), email, senha);
    }

    static ResultActions entrar(MockMvc mockMvc, RequestPostProcessor origem, String email, String senha)
            throws Exception {
        return mockMvc.perform(post("/auth/login")
                .with(origem)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + email + "\", \"senha\": \"" + senha + "\"}"));
    }
}
