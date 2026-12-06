-- ============================================================================
-- V4 - Foto do tecido guardada no banco (upload pelo sistema)
-- ============================================================================
-- Uma foto por tecido: a chave primaria e o proprio id_tecido, entao enviar outra foto substitui a anterior.
-- A foto fica numa tabela a parte para a listagem do catalogo nao carregar os bytes (so o atualizado_em,
-- que o front usa para quebrar o cache do navegador quando a foto muda).
-- O tipo e o tamanho sao conferidos pelo service e repetidos aqui, para o banco recusar o que escapar.
-- tecido.foto_url continua existindo: e o endereco externo, usado quando nao ha foto enviada.

CREATE TABLE tecido_foto (
    id_tecido     BIGINT       NOT NULL,
    conteudo      BYTEA        NOT NULL,
    tipo          VARCHAR(20)  NOT NULL,
    tamanho       INT          NOT NULL,
    atualizado_em TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT pk_tecido_foto PRIMARY KEY (id_tecido),
    CONSTRAINT fk_tecido_foto_tecido FOREIGN KEY (id_tecido) REFERENCES tecido (id_tecido) ON DELETE CASCADE,
    CONSTRAINT ck_tecido_foto_tipo CHECK (tipo IN ('image/jpeg', 'image/png', 'image/webp')),
    -- 2097152 bytes = 2 MB
    CONSTRAINT ck_tecido_foto_tamanho CHECK (tamanho > 0 AND tamanho <= 2097152)
);
