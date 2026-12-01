-- ============================================================================
-- Usuario da aplicacao com privilegio minimo (issue #96)
-- ============================================================================
-- Cria o role connectcrm_app, que le e grava dados mas nao altera a estrutura do
-- banco. As migrations continuam com o usuario dono (Flyway).
--
-- Como rodar: com psql, conectado como o dono do banco, DEPOIS das migrations:
--   psql -U <dono> -d <banco> -v senha_app="$SENHA_APP" -f criar-usuario-app.sql
-- Detalhes (Docker e Neon) em database/README.md.
--
-- Pode rodar de novo: o role so e criado se nao existir (a senha dele nao muda) e
-- os privilegios sao refeitos. Rode de novo depois de restaurar um backup.
-- Nenhuma senha fica neste arquivo.
-- ============================================================================

\set ON_ERROR_STOP on

-- A senha e obrigatoria: -v senha_app=...
\if :{?senha_app}
    SELECT length(:'senha_app') = 0 AS senha_vazia \gset
\else
    \set senha_vazia true
\endif
\if :senha_vazia
    DO $$ BEGIN RAISE EXCEPTION 'Informe a senha do usuario da aplicacao: -v senha_app=...'; END $$;
\endif

BEGIN;

DO $$
BEGIN
    IF to_regclass('public.flyway_schema_history') IS NULL THEN
        RAISE EXCEPTION 'Rode as migrations (suba o back-end com o dono do banco) antes deste script.';
    END IF;
END $$;

-- :"banco" = banco conectado; :"dono" = quem roda o Flyway (dono do historico de migrations).
SELECT current_database() AS banco \gset
SELECT tableowner AS dono FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'flyway_schema_history' \gset

-- Idempotente: o SELECT so devolve o comando se o role ainda nao existir.
SELECT format('CREATE ROLE connectcrm_app LOGIN PASSWORD %L', :'senha_app')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'connectcrm_app')
\gexec

-- Um role ja existente com poderes extras (ex.: criado pelo console do Neon, membro de
-- neon_superuser) continuaria podendo alterar o banco: nesse caso o script para.
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles r
               WHERE r.rolname = 'connectcrm_app'
                 AND (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolbypassrls
                      OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid))) THEN
        RAISE EXCEPTION 'O role connectcrm_app ja existe com privilegios extras. Apague-o e rode o script de novo.';
    END IF;
END $$;

GRANT CONNECT ON DATABASE :"banco" TO connectcrm_app;
GRANT USAGE ON SCHEMA public TO connectcrm_app;

-- Tabelas e sequences que ja existem.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM connectcrm_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO connectcrm_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO connectcrm_app;

-- O historico do Flyway e assunto do dono: a aplicacao nao le nem grava.
REVOKE ALL ON TABLE public.flyway_schema_history FROM connectcrm_app;

-- Tabelas e sequences que as proximas migrations criarem.
ALTER DEFAULT PRIVILEGES FOR ROLE :"dono" IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO connectcrm_app;
ALTER DEFAULT PRIVILEGES FOR ROLE :"dono" IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO connectcrm_app;

COMMIT;

\echo 'Usuario connectcrm_app pronto no banco' :"banco"
