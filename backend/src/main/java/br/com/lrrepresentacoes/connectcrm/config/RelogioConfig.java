package br.com.lrrepresentacoes.connectcrm.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/** O relógio vira um bean para os testes poderem controlar o tempo (ex.: janela do limite de login). */
@Configuration
public class RelogioConfig {

    @Bean
    public Clock relogio() {
        return Clock.systemUTC();
    }
}
