# Teste de sistema (ponta a ponta) com Playwright

> [!WARNING]
> **Estes testes GRAVAM dados** (cliente, tecido, entrada de estoque, pedido e interação). Rode **somente** num ambiente local ou descartável. **NUNCA** contra a produção (`https://connectcrmlr.com.br` e `https://api.connectcrmlr.com.br`): os dados do teste ficariam no banco real. Confira o `E2E_BASE_URL` antes de rodar.

Simula o revendedor no navegador, passando por front-end, API e banco (issue 6.5). Os casos estão no [plano de testes](../docs/plano-de-testes.md), seção 6.11.

| Caso | O que faz |
|---|---|
| **CT-SIS-01** | Entra pela landing, faz login, cadastra cliente e tecido, registra 40 m de entrada, cria um pedido de 12,5 m (estoque vai a 27,5 m), vê o pedido no Histórico, cancela pela ficha (estoque volta a 40 m) e registra uma interação. |
| **CT-SIS-02** | Pede 50 m de um tecido com 10 m: aparece "Estoque insuficiente", o saldo não muda e nenhum pedido é gravado. |

Cada execução cria os próprios dados, com nome único (sufixo de data e hora), e **não altera os dados de demonstração**. Os dados do teste ficam no banco: use um banco descartável (veja abaixo) e não rode contra produção.

## No CI

O job **Sistema (E2E)** (`.github/workflows/ci.yml`, issue #99) roda estes testes em todo PR que mexe em `backend/`, `frontend/`, `database/`, `e2e/`, `docker-compose.yml` ou no próprio CI. Ele sobe banco, API e front com o `docker-compose.yml` da raiz num ambiente descartável do runner (a senha do banco e a chave do JWT são geradas no próprio job, nada de segredo real), lê a senha do usuário de desenvolvimento do comentário da migration V2 e roda `npx playwright test` contra `http://localhost:8088`. Se falhar, o relatório do Playwright e os logs do Compose ficam como artefatos do job por 7 dias. O banco do Compose nasce só com as migrations V1 a V3 (sem os dados de demonstração): os cenários criam os próprios dados.

## O que precisa estar no ar

1. **Banco** PostgreSQL 17 com as migrations aplicadas.
2. **API** (back-end) apontando para esse banco.
3. **Front** (Vite) apontando para essa API (`VITE_API_URL`).

O caminho mais simples é o `docker-compose.yml` da raiz (passo a passo em `docs/docker-compose.md`; o front sobe em `http://localhost:8088`, então use `E2E_BASE_URL=http://localhost:8088`). Também dá para subir o sistema como no README da raiz (`docker compose` em `database/`, `./mvnw spring-boot:run` em `backend/` com o perfil `dev` e `npm run dev` em `frontend/`).

### Ambiente descartável (sem tocar no banco do dia a dia)

Exemplo com portas livres e um banco que se apaga no fim. Troque os valores entre `<...>`.

```bash
# 1) banco descartável
docker run -d --name e2e-pg -p 127.0.0.1:5440:5432 \
  -e POSTGRES_USER=e2e -e POSTGRES_PASSWORD=<senha-descartavel> -e POSTGRES_DB=e2e \
  -e TZ=America/Sao_Paulo -e PGTZ=America/Sao_Paulo postgres:17

# 2) API (perfil dev = migrations + dados de demonstração), na porta 8090
cd backend && ./mvnw -DskipTests package
SPRING_PROFILES_ACTIVE=dev PORT=8090 \
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5440/e2e \
SPRING_DATASOURCE_USERNAME=e2e SPRING_DATASOURCE_PASSWORD=<senha-descartavel> \
JWT_SECRET=<texto-com-pelo-menos-32-caracteres> \
CORS_ALLOWED_ORIGINS=http://localhost:5190 \
java -jar target/connect-crm-0.0.1-SNAPSHOT.jar

# 3) front, na porta 5190, falando com a API da porta 8090
cd frontend && npm ci
VITE_API_URL=http://localhost:8090 npm run dev -- --port 5190 --strictPort
```

No fim, derrube a API e o front (Ctrl+C) e remova o banco: `docker rm -f -v e2e-pg`.

## Como rodar

```bash
cd e2e
npm ci
npx playwright install chromium    # só na primeira vez
E2E_SENHA=<senha> npx playwright test
npx playwright show-report         # relatório HTML (playwright-report/)
```

No PowerShell: `$env:E2E_SENHA = "<senha>"; npx playwright test`.

### Variáveis de ambiente

| Variável | Para quê | Padrão |
|---|---|---|
| `E2E_BASE_URL` | endereço do front a testar | `http://localhost:5173` |
| `E2E_EMAIL` | e-mail do usuário de login | `revendedor@lrrepresentacoes.com.br` (usuário inicial da migration V2) |
| `E2E_SENHA` | senha desse usuário | **sem padrão** (obrigatória) |

A senha do usuário de desenvolvimento está no comentário do topo de `backend/src/main/resources/db/migration/V2__seed_inicial.sql`. Ela nunca é gravada no código nem no relatório. Se o sistema usar outro usuário (por exemplo, depois de trocar a senha), passe `E2E_EMAIL` e `E2E_SENHA`.

## Observações

- **Um navegador de cada vez** (`workers: 1`): os cenários gravam no mesmo banco.
- **Seletores:** por papel, texto e rótulo (`getByRole`, `getByText`, `getByLabel`, `getByPlaceholder`), sem CSS. Nos modais Novo Cliente, Novo Tecido, Registrar entrada, Novo Pedido e Registrar interação, o `<label>` do front não está ligado ao campo (sem `htmlFor`/`id`), então `getByLabel` não funciona ali; a função `campo()` em `support/passos.js` acha o campo pelo texto do rótulo. Se o front passar a ligar os rótulos, dá para trocar por `getByLabel`.
- **Não cobre o "Sair"**: ele vai ganhar uma confirmação em outro PR.
- O relatório (`playwright-report/`), os traços e as capturas de falha (`test-results/`) ficam fora do Git.
