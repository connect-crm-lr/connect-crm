package br.com.lrrepresentacoes.connectcrm.controller;

import br.com.lrrepresentacoes.connectcrm.config.IpDoCliente;
import br.com.lrrepresentacoes.connectcrm.dto.LoginRequest;
import br.com.lrrepresentacoes.connectcrm.dto.LoginResponse;
import br.com.lrrepresentacoes.connectcrm.service.LoginService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final LoginService loginService;
    private final IpDoCliente ipDoCliente;

    public AuthController(LoginService loginService, IpDoCliente ipDoCliente) {
        this.loginService = loginService;
        this.ipDoCliente = ipDoCliente;
    }

    // Rota liberada sem token (SecurityConfig): é aqui que o token é obtido.
    @PostMapping("/login")
    public LoginResponse login(@RequestBody @Valid LoginRequest request, HttpServletRequest http) {
        return loginService.login(request, ipDoCliente.de(http));
    }
}
