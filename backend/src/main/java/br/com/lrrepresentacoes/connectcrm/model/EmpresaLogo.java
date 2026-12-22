package br.com.lrrepresentacoes.connectcrm.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Logo da empresa. Há no máximo uma: o id é o da própria empresa, então enviar outra substitui a anterior.
 * Fica numa tabela à parte para que ler os dados da empresa não carregue os bytes. A imagem é guardada
 * exatamente como foi enviada (sem reprocessar), então um PNG transparente continua transparente.
 */
@Entity
@Table(name = "empresa_logo")
public class EmpresaLogo {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    @Id
    @Column(name = "id_empresa")
    private Short idEmpresa;

    // bytea no PostgreSQL. Sem @Lob: no Hibernate isso viraria um objeto grande (oid), e não bytea.
    @Column(name = "conteudo", nullable = false)
    private byte[] conteudo;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo;

    @Column(name = "tamanho", nullable = false)
    private int tamanho;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    protected EmpresaLogo() {
        // exigido pelo JPA
    }

    public EmpresaLogo(Short idEmpresa, byte[] conteudo, String tipo) {
        this.idEmpresa = idEmpresa;
        substituir(conteudo, tipo);
    }

    // A data muda a cada troca: a tela a usa para renovar a prévia da logo.
    public void substituir(byte[] conteudo, String tipo) {
        this.conteudo = conteudo;
        this.tipo = tipo;
        this.tamanho = conteudo.length;
        this.atualizadoEm = LocalDateTime.now(FUSO);
    }

    public Short getIdEmpresa() {
        return idEmpresa;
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
