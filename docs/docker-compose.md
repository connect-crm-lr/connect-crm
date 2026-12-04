# Subir o sistema completo com Docker Compose

Um comando sobe o **banco**, a **API** e o **front-end** do Connect CRM. Serve para testar o sistema inteiro no seu computador, sem instalar Java nem Node. Issue de referência: [#95](https://github.com/connect-crm-lr/connect-crm/issues/95).

> Isto **não é a produção**. A produção roda no Render e no Neon (veja o [guia de deploy](deploy.md)). O Compose não faz HTTPS e não tem backup agendado.

---

## 1. O que sobe

| Serviço | O que é | Porta no seu computador | Como fica "pronto" |
|---|---|---|---|
| `db` | PostgreSQL 17, com volume próprio | **nenhuma**: só a API o alcança, pela rede interna | `pg_isready` |
| `api` | API Spring Boot (`backend/Dockerfile`) | **8180** | `GET /actuator/health` responde 200 (inclui a conexão com o banco) |
| `web` | front React servido pelo Nginx (`frontend/Dockerfile`) | **8088** | o Nginx responde na raiz |

A ordem de subida é garantida por `depends_on` com `condition: service_healthy`: a API espera o banco ficar saudável, e o front espera a API. O projeto se chama `connectcrm-compose`, então os contêineres, a rede e o volume não se misturam com os de outros projetos (como o `connect-crm-db` do `database/`).

```
navegador ──► web (Nginx, :8088) ──VITE_API_URL──► api (:8180) ──rede interna──► db (PostgreSQL 17)
                                    ◄── CORS_ALLOWED_ORIGINS ──┘
```

## 2. Pré-requisito

[Docker Desktop](https://www.docker.com/products/docker-desktop/) aberto. Não precisa de Java nem de Node.

## 3. Passo a passo

Na **raiz do repositório**:

```bash
cp .env.example .env              # Windows (PowerShell): copy .env.example .env
```

Abra o `.env` e troque a **senha do banco** (`POSTGRES_PASSWORD`) e o **`JWT_SECRET`** (pelo menos 32 caracteres). O `.env` fica fora do Git. Depois:

```bash
docker compose up -d --build
docker compose ps
```

Na primeira vez, o build leva alguns minutos (baixa as imagens e compila a API e o front). Quando o `docker compose ps` mostrar os 3 serviços como `healthy`, abra:

- **Front:** http://localhost:8088
- **API:** http://localhost:8180/actuator/health

O banco nasce **vazio**, só com as tabelas e o usuário inicial (as migrations V1, V2 e V3 rodam na subida da API). Não há dados de demonstração: o perfil `dev` não é ativado. O login do usuário inicial é o da migration V2; a senha de desenvolvimento está no comentário do topo de `backend/src/main/resources/db/migration/V2__seed_inicial.sql`.

### Parar e limpar

```bash
docker compose down        # para e remove os contêineres; os dados do banco ficam no volume
docker compose down -v     # também apaga o volume: o banco volta vazio
```

O `down -v` só afeta este projeto (`connectcrm-compose`).

## 4. Variáveis do `.env`

| Variável | Para quê | Padrão |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER` | nome do banco e usuário | `connect_crm`, `connectcrm` |
| `POSTGRES_PASSWORD` | senha do banco (**obrigatória**). Só vale ao **criar** o volume; para trocar depois, `docker compose down -v` | — |
| `JWT_SECRET` | chave que assina o token de login (**obrigatória**, mínimo de 32 caracteres) | — |
| `WEB_PORT` | porta do front no seu computador | `8088` |
| `API_PORT` | porta da API no seu computador | `8180` |
| `CORS_ALLOWED_ORIGINS` | endereço do front no navegador, sem barra no final | `http://localhost:` + `WEB_PORT` |
| `VITE_API_URL` | endereço da API que o **navegador** chama | `http://localhost:` + `API_PORT` |

Sem `POSTGRES_PASSWORD` ou `JWT_SECRET`, o Compose para com uma mensagem dizendo o que falta.

### Trocar as portas

Se a 8088 ou a 8180 já estiverem em uso, troque `WEB_PORT` e `API_PORT` no `.env` e rode de novo `docker compose up -d --build`. O CORS e o endereço da API seguem as portas sozinhos. Se você acessar por outro endereço (outra máquina, outro nome), defina `CORS_ALLOWED_ORIGINS` e `VITE_API_URL` por conta própria.

> O front **grava o `VITE_API_URL` no código na hora do build**. Mudou esse endereço? Reconstrua: `docker compose up -d --build web`.

## 5. Relação com o `database/docker-compose.yml`

O compose de `database/` **continua igual** e serve para quem roda a API e o front direto na máquina (`./mvnw spring-boot:run` e `npm run dev`), só com o banco no Docker. Os dois são independentes: bancos, volumes e senhas diferentes. O compose da raiz não publica a porta do banco, então ele não disputa a porta 5432 nem a 5433 com o outro.

## 6. Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| `port is already allocated` | outra coisa usa a 8088 ou a 8180: troque `WEB_PORT` / `API_PORT` |
| `required variable ... is missing` | falta `POSTGRES_PASSWORD` ou `JWT_SECRET` no `.env` |
| A API fica `unhealthy` | veja `docker compose logs api`; a causa comum é um `JWT_SECRET` com menos de 32 caracteres |
| O front abre, mas o login dá erro de rede | o `CORS_ALLOWED_ORIGINS` ou o `VITE_API_URL` não bate com o endereço aberto no navegador |
| Troquei a senha do banco e a API não conecta | a senha só vale ao criar o volume: `docker compose down -v` e suba de novo |

## 7. Onde está

`docker-compose.yml` e `.env.example` (raiz), `frontend/Dockerfile`, `frontend/nginx.conf` e `frontend/.dockerignore`, mais o `backend/Dockerfile` que já existia (PR [#63](https://github.com/connect-crm-lr/connect-crm/pull/63)).
