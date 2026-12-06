package br.com.lrrepresentacoes.connectcrm.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Foto enviada para um tecido. Há no máximo uma por tecido: o id da foto é o próprio id do tecido,
 * então enviar outra substitui a anterior. Fica numa tabela à parte para que a listagem do catálogo
 * não carregue os bytes.
 */
@Entity
@Table(name = "tecido_foto")
public class TecidoFoto {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    @Id
    @Column(name = "id_tecido")
    private Long idTecido;

    // bytea no PostgreSQL. Sem @Lob: no Hibernate isso viraria um objeto grande (oid), e não bytea.
    @Column(name = "conteudo", nullable = false)
    private byte[] conteudo;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo;

    @Column(name = "tamanho", nullable = false)
    private int tamanho;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    protected TecidoFoto() {
        // exigido pelo JPA
    }

    public TecidoFoto(Long idTecido, byte[] conteudo, String tipo) {
        this.idTecido = idTecido;
        substituir(conteudo, tipo);
    }

    // A data muda a cada troca: o front a usa na URL (?v=...) para o navegador não mostrar a foto antiga.
    public void substituir(byte[] conteudo, String tipo) {
        this.conteudo = conteudo;
        this.tipo = tipo;
        this.tamanho = conteudo.length;
        this.atualizadoEm = LocalDateTime.now(FUSO);
    }

    public Long getIdTecido() {
        return idTecido;
    }

    public byte[] getConteudo() {
        return conteudo;
    }

    public String getTipo() {
        return tipo;
    }

    public int getTamanho() {
        return tamanho;
    }

    public LocalDateTime getAtualizadoEm() {
        return atualizadoEm;
    }
}
