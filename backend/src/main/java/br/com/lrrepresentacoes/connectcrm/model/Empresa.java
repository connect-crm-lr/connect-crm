package br.com.lrrepresentacoes.connectcrm.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Dados da empresa do revendedor, usados no cabeçalho do PDF do pedido. Existe uma só no sistema
 * (single-tenant): a chave é sempre {@link #ID}, e o banco recusa qualquer outra linha. Salvar de novo
 * altera essa mesma linha.
 */
@Entity
@Table(name = "empresa")
public class Empresa {

    public static final Short ID = 1;

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    @Id
    @Column(name = "id_empresa")
    private Short id = ID;

    @Column(name = "nome", nullable = false, length = 150)
    private String nome;

    @Column(name = "cnpj", length = 14)
    private String cnpj;

    @Column(name = "telefone", length = 13)
    private String telefone;

    @Column(name = "email", length = 150)
    private String email;

    @Column(name = "cidade", length = 100)
    private String cidade;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "uf", length = 2)
    private String uf;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    protected Empresa() {
        // exigido pelo JPA
    }

    public Empresa(String nome, String cnpj, String telefone, String email, String cidade, String uf) {
        atualizarDados(nome, cnpj, telefone, email, cidade, uf);
    }

    // Troca todos os campos de uma vez: o que não vier fica vazio (só o nome é obrigatório).
    public void atualizarDados(String nome, String cnpj, String telefone, String email, String cidade, String uf) {
        this.nome = nome;
        this.cnpj = cnpj;
        this.telefone = telefone;
        this.email = email;
        this.cidade = cidade;
        this.uf = uf;
        this.atualizadoEm = LocalDateTime.now(FUSO);
    }

    public Short getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getCnpj() {
        return cnpj;
    }

    public String getTelefone() {
        return telefone;
    }

    public String getEmail() {
        return email;
    }

    public String getCidade() {
        return cidade;
    }

    public String getUf() {
        return uf;
    }

    public LocalDateTime getAtualizadoEm() {
        return atualizadoEm;
    }
}
