-- ============================================================================
-- V5 - Dados da empresa do revendedor e logo (cabecalho do PDF do pedido)
-- ============================================================================
-- Migration so de adicao: nenhuma tabela existente muda.
-- Uma unica empresa no sistema (single-tenant): a chave primaria e sempre 1, e o CHECK impede qualquer
-- outra linha, entao salvar duas vezes altera a mesma linha, nunca cria outra.
-- CNPJ e telefone ficam so com digitos (a mascara e visual), como em cliente. O CNPJ tem 14 digitos.
-- A logo fica numa tabela a parte, no mesmo modelo de tecido_foto: a chave e o id da empresa, entao enviar
-- outra logo substitui a anterior, e ler os dados da empresa nao carrega os bytes.
-- O tipo e o tamanho sao conferidos pelo service e repetidos aqui, para o banco recusar o que escapar.

CREATE TABLE empresa (
    id_empresa    SMALLINT     NOT NULL DEFAULT 1,
    nome          VARCHAR(150) NOT NULL,
    cnpj          VARCHAR(14),
    telefone      VARCHAR(13),
    email         VARCHAR(150),
    cidade        VARCHAR(100),
    uf            CHAR(2),
    atualizado_em TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT pk_empresa PRIMARY KEY (id_empresa),
    CONSTRAINT ck_empresa_unica CHECK (id_empresa = 1),
    CONSTRAINT ck_empresa_cnpj CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$'),
    CONSTRAINT ck_empresa_telefone CHECK (telefone IS NULL OR telefone ~ '^55[0-9]{10,11}$')
);

CREATE TABLE empresa_logo (
    id_empresa    SMALLINT     NOT NULL,
    conteudo      BYTEA        NOT NULL,
    tipo          VARCHAR(20)  NOT NULL,
    tamanho       INT          NOT NULL,
    atualizado_em TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT pk_empresa_logo PRIMARY KEY (id_empresa),
    CONSTRAINT fk_empresa_logo_empresa FOREIGN KEY (id_empresa) REFERENCES empresa (id_empresa) ON DELETE CASCADE,
    CONSTRAINT ck_empresa_logo_tipo CHECK (tipo IN ('image/png', 'image/jpeg')),
    -- 1048576 bytes = 1 MB
    CONSTRAINT ck_empresa_logo_tamanho CHECK (tamanho > 0 AND tamanho <= 1048576)
);
