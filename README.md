# Connect CRM

[![CI](https://github.com/connect-crm-lr/connect-crm/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/connect-crm-lr/connect-crm/actions/workflows/ci.yml)

Sistema web de CRM para a **LR Representações**, um revendedor autônomo de tecidos que atende lojas, ateliês e confecções pelo WhatsApp. O sistema organiza clientes, tags de interesse, interações, follow-ups, o funil de negociações, o catálogo de tecidos, o estoque em metros e os pedidos, com dashboard e histórico de vendas.

**Em produção:** [https://connectcrmlr.com.br](https://connectcrmlr.com.br)

Projeto acadêmico do curso de Análise e Desenvolvimento de Sistemas (ADS) da Faculdade SESI SENAI FATESG.

## Equipe

| Integrante | Papel |
|---|---|
| Maria Eduarda Martins Passos | Gerente do projeto e Product Owner |
| Gabriel Carvalho de Oliveira | Desenvolvimento back-end e revisão de código |
| João Pedro Abdala | Banco de dados e back-end |
| Yan Santos | Desenvolvimento front-end |

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Back-end | Java 21, Spring Boot 4.1 (API REST), Spring Security com JWT, Maven Wrapper |
| Front-end | React + Vite, React Router, `lucide-react` |
| Banco de dados | PostgreSQL 17 (Docker no computador de quem desenvolve; Neon em produção) |
| Migrations | Flyway |
| Testes | JUnit 5 e Mockito (back-end), Playwright (teste de sistema ponta a ponta) |
| Integração contínua | GitHub Actions |
| Hospedagem | Render (API em Docker e front como Static Site) e Neon (banco) |

## Estrutura do repositório

```
connect-crm/
├── backend/            API REST em Spring Boot (pacote br.com.lrrepresentacoes.connectcrm)
├── frontend/           telas em React + Vite
├── database/           docker-compose do PostgreSQL, .env.example e scripts de backup
├── e2e/                teste de sistema ponta a ponta com Playwright
├── docs/               manual, deploy, arquitetura, plano de testes, roadmap e modelagem do banco
├── docker-compose.yml  sobe banco, API e front com um comando
├── render.yaml         Blueprint do Render (produção)
├── .github/            template de PR e workflows (CI e backup de produção)
├── AGENTS.md           regras técnicas e de negócio
└── CONTRIBUTING.md     fluxo de Git, commits, labels e PR
```

## Subir tudo com Docker Compose

Para testar o sistema completo (banco, API e front) sem instalar Java nem Node, na raiz do repositório:

```bash
cp .env.example .env        # Windows (PowerShell): copy .env.example .env
# abra o .env e troque POSTGRES_PASSWORD e JWT_SECRET (mínimo de 32 caracteres)
docker compose up -d --build
docker compose ps           # os 3 serviços ficam "healthy"
```

Front: http://localhost:8088 · API: http://localhost:8180. O banco nasce vazio, só com o usuário inicial. Para parar: `docker compose down` (com `-v`, apaga também o banco). Portas, variáveis e problemas comuns: [docs/docker-compose.md](docs/docker-compose.md). O compose de `database/` continua valendo para quem roda só o banco.

## Rodar para desenvolvimento

Para mexer no código, o banco roda no Docker e a API e o front rodam direto na máquina.

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Java 21 (JDK)
- Node.js 24

### 1. Banco de dados

```bash
cd database
cp .env.example .env        # Windows: copy .env.example .env
```

Abra o `database/.env` e defina a senha (`POSTGRES_PASSWORD`). Se a porta 5432 já estiver em uso no seu computador, troque o `POSTGRES_PORT` (por exemplo, para 5433). Depois:

```bash
docker compose up -d
docker compose ps           # o container connect-crm-db deve aparecer como "running"
```

### 2. Back-end

```bash
cd backend
./mvnw spring-boot:run      # Windows (PowerShell): .\mvnw.cmd spring-boot:run
```

A API sobe em `http://localhost:8080`. Na primeira execução, o Flyway cria as tabelas. Para subir com dados de teste, use o perfil `dev` (veja o [README do back-end](backend/README.md)).

### 3. Front-end

```bash
cd frontend
npm install
npm run dev
```

As telas abrem em `http://localhost:5173`.

### 4. Primeiro acesso

Abra o front (`http://localhost:8088` no Docker Compose ou `http://localhost:5173` no desenvolvimento) e entre com o **usuário inicial**, criado pela migration V2. O e-mail e a senha de desenvolvimento estão no comentário do topo de `backend/src/main/resources/db/migration/V2__seed_inicial.sql`. Essa senha é **só de desenvolvimento**: antes de o sistema entrar em uso, ela precisa ser trocada no banco da hospedagem, como explica o [passo a passo do deploy](docs/deploy.md#21-trocar-a-senha-do-usuário-inicial) (não existe tela para trocar a senha nesta versão). Como usar cada tela está no [manual do usuário](docs/manual-do-usuario.md).

### Problemas comuns

| Sintoma | O que fazer |
|---|---|
| `docker compose up` falha com porta em uso | no Compose da raiz, troque `WEB_PORT` ou `API_PORT` no `.env`; no compose de `database/`, troque o `POSTGRES_PORT` no `database/.env` (ex.: 5433) |
| O Compose para com `required variable ... is missing` | defina `POSTGRES_PASSWORD` e `JWT_SECRET` no `.env` da raiz |
| A API do Compose fica `unhealthy` | veja `docker compose logs api`; a causa comum é um `JWT_SECRET` com menos de 32 caracteres |
| O back-end não conecta no banco | confira se o container está `running` (`docker compose ps` em `database/`) e se o `database/.env` existe |
| O back-end para com erro de `JWT_SECRET` | copie a variável `JWT_SECRET` do `database/.env.example` para o seu `database/.env`. A chave precisa ter pelo menos 32 caracteres |
| `mvnw` sem permissão (Linux/WSL) | rode `chmod +x mvnw` em `backend/` |
| O front abre, mas sem dados da API | confira se a API está no ar (`http://localhost:8080` no desenvolvimento, `http://localhost:8180` no Compose) e se o `CORS_ALLOWED_ORIGINS` bate com o endereço do front |

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/manual-do-usuario.md](docs/manual-do-usuario.md) | manual do usuário: cada tela e as tarefas do dia a dia |
| [docs/deploy.md](docs/deploy.md) | como publicar: imagem Docker da API, build do front, Render, Neon e variáveis de ambiente |
| [docs/arquitetura-e-infraestrutura.md](docs/arquitetura-e-infraestrutura.md) | decisões de banco de dados e de sistemas distribuídos, com diagramas |
| [docs/docker-compose.md](docs/docker-compose.md) | subir banco, API e front com Docker Compose |
| [docs/plano-de-testes.md](docs/plano-de-testes.md) | casos de teste ligados aos requisitos e regras |
| [e2e/README.md](e2e/README.md) | teste de sistema ponta a ponta com Playwright (grava dados: só em ambiente descartável) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | branches, commits, labels, PR e definição de pronto |
| [AGENTS.md](AGENTS.md) | regras técnicas e de negócio do projeto |
| [CHANGELOG.md](CHANGELOG.md) | histórico de versões |
| [backend/README.md](backend/README.md) | perfis, testes e dados de teste do back-end |
| [database/README.md](database/README.md) | banco, backup e restauração |
| [docs/connect-crm-roadmap.md](docs/connect-crm-roadmap.md) | milestones, issues e cronograma |
