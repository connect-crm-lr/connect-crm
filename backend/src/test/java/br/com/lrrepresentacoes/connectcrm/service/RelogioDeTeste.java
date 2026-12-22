package br.com.lrrepresentacoes.connectcrm.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

/** Relógio que só anda quando o teste manda: nada de sleep para esperar a janela do limite de login. */
class RelogioDeTeste extends Clock {

    private Instant agora = Instant.parse("2026-12-21T12:00:00Z");

    void avancar(Duration tempo) {
        agora = agora.plus(tempo);
    }

    @Override
    public ZoneId getZone() {
        return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return this;
    }

    @Override
    public Instant instant() {
        return agora;
    }
}
