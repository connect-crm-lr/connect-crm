# Connect CRM — Banco de dados

PostgreSQL 17 rodando no Docker (container `connect-crm-db`). As tabelas são criadas pelo Flyway quando o back-end sobe (veja o [README do back-end](../backend/README.md)).

| Arquivo | Para que serve |
|---|---|
| `docker-compose.yml` | sobe o container do banco |
| `.env.example` | modelo do `.env` com usuário, senha, nome do banco e porta |
| `.env` | credenciais locais (**fora do Git**) |
| `scripts/` | backup, restauração e criação do usuário da aplicação |
| `backups/` | arquivos gerados pelo backup (**fora do Git**, criada pelo script) |

## Subir o banco

```bash
cd database
cp .env.example .env      # Windows: copy .env.example .env  — depois ajuste a senha
docker compose up -d
```

---

## Usuário da aplicação (privilégio mínimo)

O banco é usado por dois usuários:

| Usuário | Quem usa | O que pode fazer |
|---|---|---|
| dono do banco (`POSTGRES_USER`; no Neon, o usuário do projeto) | só o Flyway, nas migrations | criar, alterar e apagar tabelas |
| `connectcrm_app` | a aplicação, no dia a dia | `SELECT`, `INSERT`, `UPDATE` e `DELETE` nas tabelas; usar as sequences |

**Por que separar:** se a aplicação for explorada (SQL injection, senha vazada, erro de código), o invasor não consegue apagar nem alterar tabelas. O `connectcrm_app` não tem `CREATE` no schema `public`, `DROP`, `ALTER` nem `TRUNCATE`, e não acessa o histórico do Flyway (`flyway_schema_history`). Ele ainda pode criar tabelas temporárias, que o PostgreSQL libera para qualquer usuário e que somem ao fim da conexão.

O script [`scripts/criar-usuario-app.sql`](scripts/criar-usuario-app.sql) cria o usuário e dá os privilégios, inclusive para as tabelas que migrations futuras criarem. Rode **depois das migrations** (suba o back-end uma vez com o dono). A senha é informada na hora e **nunca** vai para o Git; use uma senha longa e aleatória, diferente da do dono.

### Banco local (Docker)

Na **raiz do repositório**, com o container `connect-crm-db` rodando. Troque `connectcrm` e `connect_crm` se o seu `.env` usar outro usuário ou outro nome de banco.

```bash
# Linux / WSL / Git Bash
read -rs -p "Senha do connectcrm_app: " SENHA_APP; echo
docker exec -i connect-crm-db psql -U connectcrm -d connect_crm \
  -v senha_app="$SENHA_APP" < database/scripts/criar-usuario-app.sql
unset SENHA_APP
```

```powershell
# Windows (PowerShell): o arquivo é copiado para o container, sem passar pelo terminal
docker cp .\database\scripts\criar-usuario-app.sql connect-crm-db:/tmp/criar-usuario-app.sql
$s = Read-Host "Senha do connectcrm_app (so letras e numeros)" -AsSecureString
$senha = [Net.NetworkCredential]::new('', $s).Password
docker exec connect-crm-db psql -U connectcrm -d connect_crm -v senha_app="$senha" -f /tmp/criar-usuario-app.sql
Remove-Variable senha, s
```

No PowerShell, **use só letras e números na senha**: o PowerShell 5.1 altera aspas ao passar o valor para o Docker, e a senha gravada ficaria diferente da digitada.

No fim deve aparecer `Usuario connectcrm_app pronto no banco "connect_crm"`.

Enquanto o comando roda, a senha passada em `-v senha_app` fica visível na lista de processos: não rode o script numa máquina compartilhada.

### Neon (produção)

Crie o usuário **por SQL**, com o script ou o SQL abaixo. Não use o botão de criar role do console: usuários criados pelo console, pela CLI ou pela API do Neon entram no grupo `neon_superuser` e poderiam alterar o banco (o script para se encontrar um `connectcrm_app` assim).

**Conexão direta:** rode o script e as migrations pelo host **sem `-pooler`**. O Flyway usa a URL do datasource; se a aplicação usar o host com `-pooler`, defina a variável de ambiente `SPRING_FLYWAY_URL` com a URL direta (também com `?sslmode=require`).

**Com psql (recomendado)**, usando os dados de conexão do dono, com `sslmode=require`. Deixe a senha do dono fora do comando: o psql pergunta.

```bash
read -rs -p "Senha do connectcrm_app: " SENHA_APP; echo
psql "host=<host-do-neon> dbname=<banco> user=<dono> sslmode=require" \
  -v senha_app="$SENHA_APP" -f database/scripts/criar-usuario-app.sql
unset SENHA_APP
```

**Pelo SQL Editor do Neon (só se não der para usar o psql):** o editor não entende os comandos do psql (`\set`, `\gexec`, `:'senha_app'`), então rode o SQL abaixo, conectado como o dono, trocando `<senha>`, `<banco>` e `<dono>`. Não salve o texto com a senha em nenhum arquivo. Atenção:

- ao rodar de novo, o `CREATE ROLE` falha porque o usuário já existe: pule essa linha;
- este SQL **não** confere se um `connectcrm_app` já existente tem privilégios extras (o script confere);
- a senha pode ficar guardada no histórico do editor.

```sql
CREATE ROLE connectcrm_app LOGIN PASSWORD '<senha>';

GRANT CONNECT ON DATABASE <banco> TO connectcrm_app;
GRANT USAGE ON SCHEMA public TO connectcrm_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO connectcrm_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO connectcrm_app;
REVOKE ALL ON TABLE public.flyway_schema_history FROM connectcrm_app;
ALTER DEFAULT PRIVILEGES FOR ROLE <dono> IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO connectcrm_app;
ALTER DEFAULT PRIVILEGES FOR ROLE <dono> IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO connectcrm_app;
```

### Variáveis do back-end

| Variável | Valor | Sem ela |
|---|---|---|
| `SPRING_DATASOURCE_USERNAME` | `connectcrm_app` | usa `POSTGRES_USER` |
| `SPRING_DATASOURCE_PASSWORD` | senha do `connectcrm_app` | usa `POSTGRES_PASSWORD` |
| `SPRING_FLYWAY_USER` | dono do banco | usa o usuário do datasource |
| `SPRING_FLYWAY_PASSWORD` | senha do dono | usa a senha do datasource |

No ambiente local, coloque as quatro no `database/.env` (modelo no `.env.example`). Em produção, defina como variáveis de ambiente do serviço, junto com `SPRING_DATASOURCE_URL` (no Neon, com `?sslmode=require`).

**Defina as quatro juntas.** Só com as do datasource, o Flyway tentaria rodar as migrations com o `connectcrm_app` e o back-end não subiria. Sem nenhuma delas, tudo continua como antes, com o dono.

Com só as variáveis do Flyway, ou sem nenhuma, a aplicação roda como dono **sem nenhum aviso**: confira no deploy qual usuário ela está usando.

### Mudar a senha ou refazer os privilégios

- Rodar o script de novo refaz os privilégios, mas **não troca a senha**. Para trocar, conectado como o dono, use `\password connectcrm_app` no psql.
- **Depois de restaurar um backup, rode o script de novo.** O backup não guarda privilégios, e as tabelas recriadas (inclusive o histórico do Flyway) recebem os privilégios padrão.
- Num banco novo (por exemplo, depois de `docker compose down -v`), suba o back-end só com o dono (as quatro variáveis comentadas), rode o script e então ative as variáveis.

---

## Backup e restauração (RNF-004)

Os scripts leem o **usuário** e o **nome do banco** do `database/.env` e executam o `pg_dump` / `psql` **dentro do container**, pelo socket local. A senha não é usada nem aparece nos scripts.

| Sistema | Backup | Restauração |
|---|---|---|
| Linux / WSL | `scripts/backup.sh` | `scripts/restaurar.sh` |
| Windows (PowerShell) | `scripts/backup.ps1` | `scripts/restaurar.ps1` |

Os comandos abaixo são rodados na **raiz do repositório**, com o container `connect-crm-db` rodando.

### Fazer backup

```bash
# Linux / WSL
bash database/scripts/backup.sh

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File .\database\scripts\backup.ps1
```

O arquivo é salvo em `database/backups/` com a data e a hora no nome:

```
database/backups/connect_crm_2026-10-26_1530.sql
```

O backup é um `.sql` completo (estrutura + dados + histórico do Flyway). Ele já começa apagando cada objeto antes de recriá-lo, por isso a restauração substitui o que estiver no banco.

### Restaurar

```bash
# Linux / WSL
bash database/scripts/restaurar.sh database/backups/connect_crm_2026-10-26_1530.sql

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File .\database\scripts\restaurar.ps1 .\database\backups\connect_crm_2026-10-26_1530.sql
```

- Pode passar o caminho do arquivo ou só o nome dele, se estiver em `database/backups/`.
- Sem nenhum arquivo, o script mostra os backups disponíveis (mais recente primeiro).
- O script pede para digitar `SIM` antes de restaurar. Para pular a confirmação, use `--sim` (Linux/WSL) ou `-Sim` (PowerShell).

**Depois de restaurar, rode de novo o [script do usuário da aplicação](#usuário-da-aplicação-privilégio-mínimo)**, se você usa o `connectcrm_app`, antes de subir o back-end:

- **no mesmo volume:** as tabelas recriadas recebem os privilégios padrão, e até o script rodar a aplicação consegue ler e gravar no `flyway_schema_history`;
- **num volume novo** (depois de `docker compose down -v`): o `connectcrm_app` nem existe; o script o cria.

### Cuidados

- **A restauração sobrescreve os dados atuais.** Tudo o que foi gravado depois do backup é perdido. Na dúvida, faça um backup novo antes de restaurar.
- **Pare o back-end e feche o pgAdmin antes de restaurar.** Se houver outra conexão aberta no banco, o script para e mostra quem está conectado.
- A restauração roda **numa transação só**: se der erro no meio, nada é gravado e o banco continua como estava.
- Restaure o backup no **mesmo PostgreSQL 17** do `docker-compose.yml`. Um backup gerado por uma versão mais nova pode não abrir numa mais antiga.
- O backup contém **todos os dados do sistema**, inclusive o hash da senha do usuário. Não envie o arquivo por WhatsApp, e-mail ou Git. A pasta `database/backups/` já está no `.gitignore`.
- `docker compose down -v` **apaga o volume com os dados**. Faça um backup antes, se precisar deles.
- No Windows, o `-ExecutionPolicy Bypass` libera só aquela execução do script; nenhuma configuração do sistema é alterada.

### Conferir se a restauração funcionou

Teste completo (o mesmo dos critérios de aceite da issue #24):

```bash
# 1. Contar as linhas de algumas tabelas e anotar
docker exec connect-crm-db psql -U connectcrm -d connect_crm -c "SELECT (SELECT COUNT(*) FROM cliente) AS clientes, (SELECT COUNT(*) FROM tecido) AS tecidos, (SELECT COUNT(*) FROM pedido) AS pedidos, (SELECT COUNT(*) FROM item_pedido) AS itens"

# 2. Fazer o backup
bash database/scripts/backup.sh

# 3. Apagar o banco e subir vazio
cd database
docker compose down -v
docker compose up -d
cd ..

# 4. Restaurar e contar de novo: os números têm que ser iguais aos do passo 1
bash database/scripts/restaurar.sh <arquivo gerado no passo 2>
docker exec connect-crm-db psql -U connectcrm -d connect_crm -c "SELECT (SELECT COUNT(*) FROM cliente) AS clientes, (SELECT COUNT(*) FROM tecido) AS tecidos, (SELECT COUNT(*) FROM pedido) AS pedidos, (SELECT COUNT(*) FROM item_pedido) AS itens"
```

Troque `connectcrm` e `connect_crm` se o seu `.env` usar outro usuário ou outro nome de banco.

Fora do escopo por enquanto: backup automático agendado e backup em nuvem.
