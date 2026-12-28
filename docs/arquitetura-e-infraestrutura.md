# Arquitetura e infraestrutura — Connect CRM

Documento das decisões de **banco de dados** e de **sistemas distribuídos** do Connect CRM (issue [#100](https://github.com/connect-crm-lr/connect-crm/issues/100)). Ele descreve **só o que existe** no repositório e em produção. O que não existe, ou ainda está planejado, aparece marcado e reunido na [seção 3](#3-o-que-não-existe-ou-está-planejado).

Cada tópico traz **Onde está**: os arquivos, as issues e os PRs de onde a informação vem. Dois documentos complementam este: o [guia de deploy](deploy.md) e o [README do banco](../database/README.md).

**Legenda da situação:** **Implementado** (está no repositório), **Planejado** (tem issue aberta) e **Não existe** (não há código nem issue).

---

## 0. Visão geral

O Connect CRM é um sistema web para um revendedor autônomo de tecidos (LR Representações). Tem três peças:

| Peça | Tecnologia | Onde roda |
|---|---|---|
| Front-end | React 19, Vite, React Router, `lucide-react` | Render, como Static Site |
| API | Java 21, Spring Boot 4.1, Spring Security, Spring Data JPA | Render, em container Docker |
| Banco | PostgreSQL 17 | Neon (produção); Docker no computador de quem desenvolve |

**Onde está:** `frontend/package.json`, `backend/pom.xml`, `AGENTS.md` (seção 3), `render.yaml`, `docs/deploy.md`.

---

# Parte 1 — Banco de dados

## 1.1 Plataforma

- **PostgreSQL 17** em todos os ambientes.
- **Local:** `database/docker-compose.yml` sobe o container `connect-crm-db` (imagem `postgres:17`, fuso `America/Sao_Paulo` em `TZ` e `PGTZ`, volume nomeado `postgres_data`, porta definida por `POSTGRES_PORT`). As credenciais vêm do `database/.env`, que não vai para o Git (o modelo é o `database/.env.example`).
- **Produção:** **Neon**, PostgreSQL gerenciado, na região AWS US East 1 (N. Virginia), a mesma da API no Render. No plano grátis o Neon **dorme depois de 5 minutos sem conexão** e tem cota de **100 CU-h por mês**.
- **Fuso:** o banco, o Hibernate (`hibernate.jdbc.time_zone`) e a imagem da API usam `America/Sao_Paulo`.

**Onde está:** `database/docker-compose.yml`, `backend/src/main/resources/application.yaml`, `backend/Dockerfile`, `docs/deploy.md` (seções 1, 2 e 8), `render.yaml` (`region: virginia`). PRs [#4](https://github.com/connect-crm-lr/connect-crm/pull/4) (Docker Compose do banco) e [#63](https://github.com/connect-crm-lr/connect-crm/pull/63) (preparo do deploy).

## 1.2 Single-tenant e como seria multi-tenant

**Decisão: single-tenant.** O sistema atende **um único revendedor**, e existe um único usuário, criado pela migration V2. Não há perfis de acesso nem cadastro de usuários no MVP (ficam para versões futuras, `AGENTS.md` seção 9).

O modelo já carrega o **dono do dado** em parte das tabelas: a coluna `id_usuario` existe em `cliente`, `negociacao`, `interacao`, `follow_up` e `pedido`. Hoje todo registro novo recebe o usuário logado (JWT), mas **nenhuma consulta filtra por ele**, porque só existe um.

| Item | Situação |
|---|---|
| Um único revendedor por instalação | **Implementado** |
| `id_usuario` gravado nas tabelas de negócio | **Implementado** (5 tabelas) |
| Isolamento entre vários revendedores (multi-tenant) | **Não existe** |

**Como seria uma versão multi-tenant** (proposta, sem código nem issue). Em ordem crescente de isolamento:

| Estratégia | Como seria | Custo |
|---|---|---|
| **Banco compartilhado, tabelas compartilhadas** | Uma coluna de empresa (tenant) em todas as tabelas, inclusive `tecido`, `estoque`, `tag` e as tabelas de itens, que hoje não têm dono. Toda consulta filtraria por ela, e as constraints únicas passariam a incluí-la (ex.: `cpf_cnpj`, `tag.nome`, `(id_tecido, cor)`). Dá para reforçar com *row level security* do PostgreSQL | menor |
| **Schema por empresa** | Um schema por revendedor no mesmo banco; o Flyway rodaria as migrations em cada schema | médio |
| **Banco por empresa** | Um banco (ou projeto Neon) por revendedor, escolhido pelo token | maior |

Em qualquer uma delas o JWT passaria a carregar a empresa, e o `usuario` ganharia perfis. A regra "todo dado novo recebe o usuário logado" já está pronta para isso.

**Onde está:** `backend/src/main/resources/db/migration/V1__criar_tabelas.sql`, `AGENTS.md` (seções 5.2 e 9), `docs/connect-crm-revisao-modelagem-banco.md`.

## 1.3 Modelagem

São **12 tabelas**, criadas pela migration V1:

| Grupo | Tabelas |
|---|---|
| Acesso | `usuario` |
| Relacionamento com o cliente | `cliente`, `tag`, `cliente_tag`, `interacao`, `follow_up`, `negociacao` |
| Catálogo e estoque | `tecido`, `estoque`, `entrada_estoque` |
| Vendas | `pedido`, `item_pedido` |

**Relacionamentos principais:** cliente 1:N negociação, interação, follow-up e pedido; cliente N:N tag (por `cliente_tag`); tecido 1:N estoque (uma linha por tecido + cor); estoque 1:N entrada de estoque; pedido 1:N item de pedido, e cada item aponta para uma linha de estoque; um pedido pode vir de uma negociação (opcional).

**Constraints**, escolhidas para o banco recusar o dado inválido mesmo que o Java falhe:

| Tipo | Exemplos |
|---|---|
| Chave primária e estrangeira | `bigint GENERATED ALWAYS AS IDENTITY`; todas as relações com `FOREIGN KEY` |
| Único | `usuario.email`; `cliente.cpf_cnpj` (aceita vários `NULL`); `tag.nome` sem diferenciar maiúsculas (índice em `LOWER(nome)`); estoque por `(id_tecido, cor)`; item por `(id_pedido, id_estoque)` |
| `CHECK` de valores fixos | `negociacao.estagio`, `interacao.tipo`, `pedido.forma_pagamento`, `pedido.status`, espelhando os `enum` do Java |
| `CHECK` numérico | `tecido.preco_metro > 0`; **`estoque.metragem >= 0`** (o saldo nunca fica negativo); `entrada_estoque.metragem > 0`; `pedido.total >= 0`; `item_pedido.metragem > 0` e `preco_metro > 0` |
| Índices | um por chave estrangeira |
| Tipos | dinheiro e metragem em `numeric(10,2)`, no Java `BigDecimal` |

A migration V3 separou a cor do código no estoque: `codigo` (opcional, `VARCHAR(20)`) e `cor` (obrigatória, `VARCHAR(50)`), com a única `(id_tecido, cor)`.

**Exclusão lógica.** `cliente` e `tecido` **nunca são apagados**: a coluna `ativo` passa a `false`, e o histórico fica preservado. As listagens mostram só os ativos, com opção de ver os inativos e reativar. O service bloqueia desativar cliente com pedido `EM_ABERTO` ou negociação em andamento. Pedido **cancelado** também não é apagado: muda para `CANCELADO` e devolve a metragem ao estoque. A única exclusão física de negócio é a de **tag**, que remove os vínculos em `cliente_tag` (`ON DELETE CASCADE`) e pede confirmação.

**Onde está:** `backend/src/main/resources/db/migration/V1__criar_tabelas.sql` e `V3__separar_cor_codigo_estoque.sql`, `docs/connect-crm-revisao-modelagem-banco.md` (modelagem e motivos), `AGENTS.md` (seções 5 e 6.5). PRs [#9](https://github.com/connect-crm-lr/connect-crm/pull/9) (V1 e V2), [#91](https://github.com/connect-crm-lr/connect-crm/pull/91) (V3).

## 1.4 Arquitetura de acesso

| Tema | Como é feito | Onde está |
|---|---|---|
| **JPA** | Spring Data JPA com entidades em `model/` e repositórios em `repository/`. `ddl-auto: validate`: o Hibernate só confere o mapeamento e **nunca cria nem altera tabelas**. `open-in-view: false`. Algumas consultas são nativas (busca de clientes, `INSERT ... ON CONFLICT` do estoque) | `backend/.../model`, `.../repository`, `application.yaml` |
| **Transações** | Cada operação de negócio é um método `@Transactional` do service: tudo é gravado ou nada é. Consultas usam `readOnly = true`. Confirmar pedido, cancelar pedido e registrar entrada de estoque são as operações críticas (`AGENTS.md` seção 6.1) | `backend/.../service/PedidoService.java`, `EstoqueService.java` |
| **Bloqueio pessimista** | `@Lock(PESSIMISTIC_WRITE)` (`SELECT ... FOR UPDATE`) em três consultas: as linhas de estoque de um pedido (ordenadas por id, o que evita *deadlock* entre dois pedidos com os mesmos tecidos), o pedido (dois cancelamentos ao mesmo tempo não devolvem o estoque duas vezes) e a linha de estoque da entrada (duas entradas não perdem a soma). O `INSERT ... ON CONFLICT` resolve a corrida das duas primeiras entradas de uma cor | `EstoqueRepository.java`, `PedidoRepository.java`; testes de concorrência em `backend/src/test` |
| **Flyway** | Migrations versionadas em `db/migration` (V1, V2, V3), aplicadas quando a API sobe. **Migration aplicada nunca é editada**: toda mudança entra numa nova. O perfil `dev` acrescenta `db/dev` (dados de teste e de demonstração), que **nunca vai para produção** | `backend/src/main/resources/db/`, `application-dev.yaml` |
| **Pool de conexões** | HikariCP com no máximo 5 conexões e nenhuma ociosa guardada (`minimum-idle: 0`, `idle-timeout` de 60 s), para o Neon conseguir dormir | `application.yaml`; PR [#63](https://github.com/connect-crm-lr/connect-crm/pull/63) |

## 1.5 Infraestrutura do banco

| Ambiente | Como é provisionado | Observações |
|---|---|---|
| Desenvolvimento | `docker compose up -d` em `database/`; a API cria as tabelas pelo Flyway | volume nomeado; recriar do zero: `docker compose down -v` |
| Testes (CI) | serviço `postgres:17` descartável no GitHub Actions | `.github/workflows/ci.yml` |
| Produção | projeto no Neon (plano grátis), criado pelo painel do Neon | o Flyway cria as tabelas no primeiro deploy; ver `docs/deploy.md` seção 5 |

**Dois endereços no Neon:** o **direto** (usado pelo Flyway e pelo `psql`) e o `-pooler`. As migrations exigem o direto. Toda conexão usa `sslmode=require`.

**Onde está:** `database/docker-compose.yml`, `.github/workflows/ci.yml`, `docs/deploy.md` (seções 2 e 5).

## 1.6 Backup

| Camada | O que é | Situação |
|---|---|---|
| **Scripts locais** | `database/scripts/backup.sh` e `backup.ps1` rodam `pg_dump` dentro do container e geram um `.sql` com data e hora (`--clean --if-exists --no-owner --no-privileges`); `restaurar.sh` e `restaurar.ps1` restauram com confirmação. Servem para o banco local do Docker | **Implementado** (PR [#28](https://github.com/connect-crm-lr/connect-crm/pull/28), RNF-004) |
| **Restauração do Neon** | recurso do próprio Neon: devolve o banco a **qualquer ponto das últimas 6 horas** (janela do plano grátis, segundo a [documentação oficial do Neon](https://neon.com/faqs/free-plan-limits-and-quotas)) | **Implementado** (recurso do Neon, documentado em `database/README.md`, [#97](https://github.com/connect-crm-lr/connect-crm/issues/97)) |
| **`pg_dump` agendado no GitHub Actions** | workflow `.github/workflows/backup-producao.yml`, descrito abaixo | **Implementado** ([#97](https://github.com/connect-crm-lr/connect-crm/issues/97), PR [#110](https://github.com/connect-crm-lr/connect-crm/pull/110)) |

O banco de produção tem **duas camadas de backup**, que se completam:

1. **Restauração do Neon:** o próprio Neon volta o banco a qualquer ponto das últimas **6 horas**. Serve para desfazer um erro recente.
2. **`pg_dump` diário no GitHub Actions** (`.github/workflows/backup-producao.yml`): todo dia às **06:00 UTC (03:00 de Brasília)**, e também sob demanda (`workflow_dispatch`), o workflow
   - roda o `pg_dump` na versão 17 e confere que o dump **tem dados** (falha se vier vazio);
   - **criptografa** o dump com `gpg` (AES-256), com a senha do secret `BACKUP_PASSPHRASE`, porque o repositório é público;
   - **testa a descriptografia** do arquivo e guarda só o `.gpg` como artefato por **14 dias**.

   A **primeira execução foi em 03/12/2026**, manual (`workflow_dispatch`), e terminou com sucesso.

**Como restaurar:** baixar o artefato → `gpg --decrypt` → `pg_restore`, de preferência primeiro num banco descartável (passo a passo em `database/README.md`, seção "Backup de produção"). Depois de restaurar num banco que usa o usuário `connectcrm_app`, é preciso rodar `database/scripts/criar-usuario-app.sql` de novo.

**Onde está:** `database/scripts/`, `.github/workflows/backup-producao.yml`, `database/README.md` (seções "Backup e restauração" e "Backup de produção"), issue #97 e PR #110.

## 1.7 Segurança do banco

| Medida | Como é | Onde está |
|---|---|---|
| **Privilégio mínimo** | a API roda como `connectcrm_app`, que lê e grava dados, mas **não** cria, altera nem apaga tabelas, não lê o histórico do Flyway e não é superusuário. O Flyway continua com o usuário dono. A API só usa o `connectcrm_app` quando as 4 variáveis (`SPRING_DATASOURCE_USERNAME/PASSWORD` e `SPRING_FLYWAY_USER/PASSWORD`) são definidas juntas | `database/scripts/criar-usuario-app.sql`, `application.yaml`, `database/README.md`; PR [#103](https://github.com/connect-crm-lr/connect-crm/pull/103) |
| **TLS na conexão** | `sslmode=require` na URL do Neon | `docs/deploy.md`, `render.yaml` |
| **Senhas fora do repositório** | `database/.env` está no `.gitignore`; só o `.env.example` (sem valores reais) é versionado; em produção, as credenciais ficam em variáveis do painel do Render (`sync: false` no Blueprint) e nos *secrets* do GitHub | `database/.env.example`, `render.yaml` |
| **Senha dos usuários** | gravada com BCrypt (`passwordEncoder.encode()`); a senha inicial da V2 é só de desenvolvimento e é trocada no primeiro deploy | `SecurityConfig.java`, `docs/deploy.md` (seção 2.1) |
| **Dados de teste fora de produção** | os dados da `db/dev` só entram com o perfil `dev` | `application-dev.yaml` |

---

# Parte 2 — Sistemas distribuídos

## 2.1 Aplicação

CRM web com: login, clientes e tags, ficha do cliente, interações, follow-ups, funil de negociações, catálogo de tecidos, estoque com entradas, pedidos (pagar e cancelar), dashboard e histórico de vendas. A nova interface inclui uma landing page pública (PR [#107](https://github.com/connect-crm-lr/connect-crm/pull/107)).

O sistema é **distribuído em três processos independentes**, em máquinas diferentes: o navegador (que roda o front), a API e o banco. Só a API conversa com o banco, e o front só conversa com a API.

**Onde está:** `README.md`, `AGENTS.md` (seção 9), `frontend/src/pages/`.

## 2.2 Arquitetura em camadas

**Back-end** (pacote `br.com.lrrepresentacoes.connectcrm`):

| Camada | Pacote | Responsabilidade |
|---|---|---|
| Entrada | `config/` | filtro `RequestIdFilter`, CORS, Spring Security (JWT) |
| Apresentação | `controller/` | recebe a requisição HTTP, valida o corpo e devolve JSON |
| Transferência | `dto/` | objetos de entrada e saída (`*Request`, `*Response`), sem expor as entidades |
| Negócio | `service/` | regras de negócio e transações |
| Persistência | `repository/` e `model/` | Spring Data JPA e entidades |
| Erros | `exception/` | `GlobalExceptionHandler` com um formato único de erro |

Cada camada só chama a de baixo. As regras de negócio ficam nos services; o banco garante as restrições de dados.

**Front-end:** `pages/` (uma tela por arquivo), `components/` (ficha do cliente, menu, modais), `routes/` (React Router, com rotas protegidas), `services/` (todas as chamadas à API, por `chamarApi`), `utils/` (formatadores).

**Padrões de projeto** (comentados no código): Singleton (beans do Spring), Factory Method (`TagResponse.de(tag)`), Iterator (`for-each` e `stream()`) e Decorator (`@Transactional`). Ver `AGENTS.md` seção 8.1.

## 2.3 Componentes

**Diagrama 1 — componentes**

```mermaid
flowchart TB
    subgraph NAV["Navegador do usuário"]
        SPA["Front-end React + Vite<br/>pages, components, services/api.js"]
    end

    subgraph APIB["API Spring Boot (Java 21)"]
        direction TB
        FIL["Filtros: RequestIdFilter, CORS,<br/>Spring Security (JWT)"]
        CTL["Controllers REST"]
        SVC["Services (@Transactional)"]
        REP["Repositories (Spring Data JPA)"]
        ACT["Actuator: health, liveness,<br/>metrics, prometheus"]
        FIL --> CTL --> SVC --> REP
    end

    DB[("PostgreSQL 17<br/>Neon")]
    FLY["Flyway<br/>migrations V1 a V3"]
    WA["WhatsApp<br/>(link wa.me)"]
    CRON["cron-job.org"]
    CI["GitHub Actions<br/>(CI)"]

    SPA -->|"HTTPS, REST/JSON, Bearer JWT"| FIL
    REP -->|"JDBC com TLS"| DB
    FLY -->|"na subida da API"| DB
    SPA -.->|"abre o link no navegador"| WA
    CRON -->|"GET /actuator/health/liveness"| ACT
    CI -.->|"testes, lint, build, imagem Docker, teste de sistema (E2E)"| APIB
```

| Componente | Responsabilidade | Onde está |
|---|---|---|
| Front-end | telas, validação de formulário, guarda o token do login no `localStorage` | `frontend/` |
| API | regras de negócio, autenticação, acesso ao banco | `backend/` |
| Banco | persistência e restrições de dados | `backend/src/main/resources/db/migration/` |
| Flyway | versiona e aplica o esquema do banco | `backend/src/main/resources/db/` |
| CI | build, testes, lint, build da imagem Docker e teste de sistema (E2E) em cada PR | `.github/workflows/ci.yml` |

## 2.4 Serviços (rotas da API)

Tiradas dos controllers em `backend/src/main/java/br/com/lrrepresentacoes/connectcrm/controller/`. Todas exigem o cabeçalho `Authorization: Bearer <token>`, **exceto** as marcadas como públicas.

| Recurso | Rotas | Acesso |
|---|---|---|
| Autenticação | `POST /auth/login` | pública |
| Clientes | `GET /clientes` (busca, tag, inativos), `GET /clientes/pagina` (os mesmos filtros + page, size), `GET /clientes/{id}`, `POST /clientes`, `PUT /clientes/{id}`, `PATCH /clientes/{id}/desativar`, `PATCH /clientes/{id}/reativar` | token |
| Tags | `GET /tags`, `POST /tags`, `GET /tags/{id}/uso`, `DELETE /tags/{id}` | token |
| Interações | `GET` e `POST /clientes/{idCliente}/interacoes` | token |
| Follow-ups | `GET` e `POST /clientes/{idCliente}/follow-ups`, `PATCH /follow-ups/{id}/concluir`, `GET /follow-ups/pendencias` | token |
| Negociações (funil) | `GET /negociacoes`, `POST /negociacoes`, `PATCH /negociacoes/{id}/etapa` | token |
| Tecidos | `GET /tecidos`, `GET /tecidos/{id}`, `POST /tecidos`, `PUT /tecidos/{id}`, `PATCH /tecidos/{id}/desativar`, `PATCH /tecidos/{id}/reativar` | token |
| Foto do tecido | `GET /tecidos/{id}/foto` | pública |
| Foto do tecido | `POST /tecidos/{id}/foto` (multipart, campo `arquivo`), `DELETE /tecidos/{id}/foto` | token |
| Estoque | `GET /estoque` (busca, só estoque baixo), `POST /estoque/entradas`, `GET /estoque/{id}/entradas` | token |
| Pedidos | `GET /pedidos` (cliente, status, período), `GET /pedidos/pagina` (status, período, busca, page, size), `GET /pedidos/total`, `GET /pedidos/{id}`, `POST /pedidos`, `PATCH /pedidos/{id}/pagar`, `PATCH /pedidos/{id}/cancelar` | token |
| Empresa | `GET /empresa`, `PUT /empresa`, `POST /empresa/logo` (multipart, campo `arquivo`), `GET /empresa/logo`, `DELETE /empresa/logo` | token |
| Painel | `GET /dashboard` | token |
| Saúde | `GET /actuator/health` e `GET /actuator/health/liveness` | públicas |
| Métricas | `GET /actuator/info`, `/actuator/metrics`, `/actuator/prometheus` | token |

Erros seguem um formato único (`status`, `erro`, `mensagem`, `caminho`, `dataHora`, `campos`), com `400` para validação, `401` sem login, `404`, `409` para conflito de dados, `422` para regra de negócio e `500` para erro inesperado.

As rotas `/pagina` devolvem uma página por vez (`itens`, `pagina`, `tamanho`, `totalItens`, `totalPaginas`). `page` começa em 0 e `size` vai de 1 a 100 (padrão 20); fora disso, `400`. Em pedidos, a `busca` aceita o nome do cliente (sem diferenciar maiúsculas e acentos) ou o número do pedido (`#P-0016`, `P-16` ou `16`).

### 2.4.1 API da empresa (contrato)

Os dados da empresa do revendedor (nome, CNPJ, contato e logo) saem no cabeçalho do PDF do pedido. Há **uma única empresa** no sistema (single-tenant): `PUT /empresa` cria os dados na primeira vez e altera a mesma linha nas seguintes. As tabelas são `empresa` e `empresa_logo` (migration V5). Todas as rotas exigem `Authorization: Bearer <token>`, inclusive `GET /empresa/logo`: quem mostra a imagem na tela busca o arquivo com o token (`fetch`) e usa um endereço temporário do navegador, porque o `<img>` não envia o cabeçalho.

| Rota | Corpo | Resposta |
|---|---|---|
| `GET /empresa` | — | `200` com a empresa |
| `PUT /empresa` | JSON (abaixo) | `200` com a empresa gravada |
| `POST /empresa/logo` | `multipart/form-data`, campo `arquivo` | `200` com a empresa, já com `logoAtualizadaEm` novo |
| `GET /empresa/logo` | — | `200` com os bytes da imagem (`Content-Type: image/png` ou `image/jpeg`, `Cache-Control: private, no-cache`); `404` se não há logo |
| `DELETE /empresa/logo` | — | `204` sem corpo, também quando não havia logo ou empresa |

**JSON da empresa** (`PUT` envia os seis primeiros campos; `GET`, `PUT` e `POST /empresa/logo` respondem com os sete):

```json
{
  "nome": "Empresa Exemplo Ltda",
  "cnpj": "12345678000199",
  "telefone": "5562999998888",
  "email": "contato@exemplo.com.br",
  "cidade": "Goiânia",
  "uf": "GO",
  "logoAtualizadaEm": "2026-12-21T10:30:15"
}
```

| Campo | Regra |
|---|---|
| `nome` | obrigatório, até 150 caracteres |
| `cnpj` | opcional; só dígitos, **14** (a máscara é tirada pela API; o dígito verificador não é conferido, como no cliente) |
| `telefone` | opcional; no padrão do cliente: `55` + DDD + número, 12 ou 13 dígitos; a máscara é tirada pela API |
| `email` | opcional, e-mail válido, até 150 caracteres |
| `cidade` | opcional, até 100 caracteres |
| `uf` | opcional, 2 letras (gravada em maiúsculas) |
| `logoAtualizadaEm` | só na resposta; `null` sem logo. Muda a cada troca da logo: a tela a usa para saber se há logo e para renovar a prévia |

Campo opcional em branco é gravado como `null`. O `PUT` troca todos os campos de uma vez: o que não vier vira `null` (só `nome` é obrigatório).

**Sem empresa cadastrada**, `GET /empresa` responde `200` com o mesmo JSON e **todos os campos `null`** (nunca `404`), então a tela abre vazia. O PDF do pedido simplesmente omite o que não está cadastrado.

**Logo:** PNG ou JPEG, reconhecida pelos **bytes** do arquivo (o nome e o `Content-Type` enviados não valem), até **1 MB** e até **2000 × 2000 px**. A imagem é guardada exatamente como foi enviada, sem reprocessar: PNG com fundo transparente continua transparente. Enviar outra logo substitui a anterior. A empresa precisa estar cadastrada antes (a logo pertence a ela).

**Erros** (formato único de erro da seção 2.4):

| Situação | Status | `mensagem` |
|---|---|---|
| `PUT` com campo inválido | `400` | uma mensagem por campo em `campos` (ex.: "O nome é obrigatório") |
| Sem login ou token inválido | `401` | — |
| `GET /empresa/logo` sem logo | `404` | "A empresa não tem logo" |
| `POST /empresa/logo` sem a parte `arquivo` | `400` | "Envie o arquivo no campo 'arquivo'" |
| `POST /empresa/logo` sem empresa cadastrada | `422` | "Cadastre os dados da empresa antes de enviar a logo" |
| Arquivo vazio | `422` | "Envie um arquivo de logo" |
| PNG/JPEG acima de 1 MB (ou qualquer arquivo acima de 2 MB) | `422` | "A logo pode ter no máximo 1 MB" |
| Não é PNG nem JPEG (inclui GIF, WebP, SVG) | `422` | "Formato de logo não aceito: envie uma imagem PNG ou JPEG" |
| Acima de 2000 × 2000 px | `422` | "A logo pode ter no máximo 2000 x 2000 pixels (a sua tem 3000 x 1500)" |
| Cabeçalho de PNG/JPEG ilegível | `422` | "Não foi possível ler a imagem da logo: envie outro arquivo" |

## 2.5 Integrações

| Integração | O que faz | Situação |
|---|---|---|
| **WhatsApp por link (`wa.me`)** | o botão "Enviar WhatsApp" abre `https://wa.me/<telefone>?text=<mensagem>` no navegador; a mensagem é montada no front. **Não há chamada a API do WhatsApp** | **Implementado** (`frontend/src/pages/Clientes.jsx`, `frontend/src/components/FichaCliente.jsx`) |
| **cron-job.org** | serviço externo gratuito que chama `GET https://api.connectcrmlr.com.br/actuator/health/liveness` a cada 10 minutos, 24 horas por dia (`*/10 * * * *`), para a API não dormir. O liveness não consulta o banco, então o Neon continua dormindo | **Implementado** como configuração externa, em produção; documentado em `docs/deploy.md` (PR [#109](https://github.com/connect-crm-lr/connect-crm/pull/109)) |
| **GitHub Actions** | CI em todo PR. O *ruleset* `protecao-main-develop` (branches `main` e `develop`) exige PR com 1 aprovação e os **3 checks do CI** (`Back-end (build e testes)`, `Back-end (imagem Docker)` e `Front-end (lint e build)`), permite **só merge commit** e bloqueia *force push* e exclusão | **Implementado** (`.github/workflows/ci.yml`, PR [#13](https://github.com/connect-crm-lr/connect-crm/pull/13)) |
| API oficial do WhatsApp, e-mail de recuperação de senha | — | **Não existe** (fora do MVP, `AGENTS.md` seção 9) |

## 2.6 Protocolos

| Trecho | Protocolo | Detalhe |
|---|---|---|
| Navegador → front-end | **HTTPS** | arquivos estáticos servidos pelo Render, com TLS gerenciado |
| Navegador → API | **HTTPS**, **REST** com **JSON** | verbos `GET`, `POST`, `PUT`, `PATCH`, `DELETE`; data no formato ISO |
| Autenticação | **JWT** (HS256), cabeçalho `Authorization: Bearer` | validade de 8 horas por padrão (`JWT_EXPIRACAO_HORAS`); sem sessão no servidor (*stateless*) |
| Entre origens | **CORS** | a API só aceita as origens da variável `CORS_ALLOWED_ORIGINS` |
| API → banco | **JDBC** sobre o protocolo do PostgreSQL, com **TLS** (`sslmode=require`) | pool HikariCP |
| Monitoramento externo | **HTTPS** `GET` | cron-job.org chamando o liveness |

**Domínio próprio — Implementado** (em produção desde 02/12/2026): o front fica em `connectcrmlr.com.br` (e `www`) e a API em `api.connectcrmlr.com.br`; os endereços `.onrender.com` continuam respondendo. A documentação do domínio e do DNS está em `docs/deploy.md` (PR [#109](https://github.com/connect-crm-lr/connect-crm/pull/109)).

## 2.7 Implantação

**Diagrama 2 — implantação**

```mermaid
flowchart LR
    U["Navegador"]

    subgraph REND["Render (planos grátis)"]
        F["Static Site (front)<br/>connectcrmlr.com.br e www"]
        A["Web Service Docker (API)<br/>api.connectcrmlr.com.br"]
    end

    N[("Neon: PostgreSQL 17<br/>AWS US East 1")]
    C["cron-job.org"]
    GH["GitHub: repositório e CI (Actions)"]

    U -->|"HTTPS: baixa o front"| F
    U -->|"HTTPS: REST/JSON + JWT"| A
    A -->|"JDBC com TLS<br/>conexão direta, sem pooler"| N
    C -->|"GET /actuator/health/liveness<br/>a cada 10 min"| A
    GH -.->|"render.yaml (Blueprint)"| REND
```

A issue previa o front na Vercel, mas ele foi publicado **no Render, como Static Site**, junto com a API (`render.yaml`). A API e o banco ficam na mesma região para reduzir a latência.

**Planos grátis dormem:** a API do Render dorme depois de 15 minutos sem requisição; o Neon, depois de 5 minutos sem conexão. A primeira chamada depois disso acorda os dois e pode levar muitos segundos.

**Onde está:** `render.yaml`, `docs/deploy.md`, PRs [#63](https://github.com/connect-crm-lr/connect-crm/pull/63) e [#109](https://github.com/connect-crm-lr/connect-crm/pull/109).

## 2.8 Provisionamento

| O que | Como | Onde está |
|---|---|---|
| Imagem da API | `backend/Dockerfile`, em duas etapas (compila com o Maven Wrapper e roda só o `.jar` numa JRE 21), usuário sem privilégios, `TZ` e `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75` | `backend/Dockerfile`, `backend/.dockerignore` |
| Serviços na nuvem | Blueprint do Render: um Web Service Docker (`plan: free`, `region: virginia`, `healthCheckPath: /actuator/health/liveness`) e um Static Site (`npm ci && npm run build`, pasta `dist`, *rewrite* de `/*` para `/index.html`) | `render.yaml` |
| Segredos | declarados com `sync: false`: o Render pergunta o valor ao criar o Blueprint | `render.yaml` |
| Banco | Neon, criado pelo painel; esquema criado pelo Flyway na subida | `docs/deploy.md` |
| Usuário da aplicação | script SQL rodado uma vez, depois do primeiro deploy (**deploy em 2 etapas**) | `database/scripts/criar-usuario-app.sql`, `docs/deploy.md` (seção 5) |
| Banco local | `docker compose` do `database/` | `database/docker-compose.yml` |
| Sistema completo local | `docker compose up -d --build` na raiz (banco, API e front, projeto `connectcrm-compose`) | `docker-compose.yml`, `docs/docker-compose.md` |

## 2.9 Orquestração

| Nível | Situação |
|---|---|
| **Render** orquestra os dois serviços pelo Blueprint: constrói a imagem, sobe o container e confere o *health check* | **Implementado** (`render.yaml`) |
| **GitHub Actions** orquestra a verificação do código: detecta as pastas alteradas e roda back-end, imagem Docker, front-end e o teste de sistema (E2E) | **Implementado** (`.github/workflows/ci.yml`) |
| **Docker Compose do banco** (`database/docker-compose.yml`, só o PostgreSQL) | **Implementado** |
| **Docker Compose do sistema completo** (`docker-compose.yml` na raiz: `db`, `api` e `web`, com `healthcheck` e `depends_on: service_healthy`; só `api` (8180) e `web` (8088) publicam portas, o banco não) | **Implementado** (issue [#95](https://github.com/connect-crm-lr/connect-crm/issues/95), PR [#114](https://github.com/connect-crm-lr/connect-crm/pull/114)) |
| **Teste de sistema ponta a ponta** (`e2e/`, Playwright): simula o revendedor no navegador, passando por front, API e banco (casos CT-SIS-01 e CT-SIS-02 do plano de testes). **Grava dados**: roda só em ambiente descartável. No CI, o job **Sistema (E2E)** o roda a cada PR, com o sistema subido pelo Docker Compose num ambiente descartável do runner; o relatório vai como artefato se falhar | **Implementado** (PR [#116](https://github.com/connect-crm-lr/connect-crm/pull/116); no CI, issue [#99](https://github.com/connect-crm-lr/connect-crm/issues/99)) |
| Kubernetes, Swarm ou outro orquestrador | **Não existe** |

## 2.10 Observabilidade

| Recurso | Como é | Onde está |
|---|---|---|
| **Health check** | `GET /actuator/health` confere o banco (anônimo vê só o status; usuário logado vê os componentes) | `application.yaml`, `SecurityConfig.java`; PR [#102](https://github.com/connect-crm-lr/connect-crm/pull/102) |
| **Liveness** | `GET /actuator/health/liveness` responde sem token e **sem consultar o banco**; é o endereço do *health check* do Render e do cron-job.org | `application.yaml` (grupo `liveness` com o indicador `ping`) |
| **Métricas** | `/actuator/metrics` e `/actuator/prometheus` (formato Prometheus), só com token | `application.yaml`, `pom.xml` (`micrometer-registry-prometheus`) |
| **ID da requisição** | cada requisição recebe um `X-Request-Id` (o do cliente, se for válido, com até 64 letras, números, `.`, `_` ou `-`; senão, um UUID), devolvido na resposta e escrito em **toda linha de log** da requisição (`%5p [%X{requestId}]`) | `backend/.../config/RequestIdFilter.java` |
| **Logs** | saem na saída padrão do container; no Render, ficam no painel do serviço | — |
| Servidor de métricas (Prometheus, Grafana), alertas, rastreamento distribuído, agregação de logs | **Não existe**: o endpoint `/actuator/prometheus` existe, mas nenhum servidor o coleta | — |

## 2.11 Segurança

| Medida | Como é | Onde está |
|---|---|---|
| **Autenticação** | login por e-mail e senha; a API devolve um **JWT HS256** assinado com a chave `JWT_SECRET` (mínimo de 32 caracteres; sem ela a API não sobe); toda rota fora da lista pública exige o token | `SecurityConfig.java`, `AuthService.java`; PR [#64](https://github.com/connect-crm-lr/connect-crm/pull/64) |
| **Senhas** | BCrypt; a mensagem de recuperação de senha é sempre a mesma, para qualquer e-mail | `AGENTS.md` (seção 6.7) |
| **Sem sessão e sem CSRF** | API *stateless*, sem cookie de sessão | `SecurityConfig.java` |
| **CORS** | só as origens da variável `CORS_ALLOWED_ORIGINS` | `CorsConfig.java`, `render.yaml` |
| **Actuator restrito** | só `health` e `liveness` são públicos; `info`, `metrics` e `prometheus` exigem token; os demais endpoints do Actuator não são expostos | `application.yaml`, `SecurityConfig.java`; testes em `ObservabilidadeIntegracaoTest` |
| **Validação** | `@Valid` nos DTOs; o `X-Request-Id` recebido é validado para não poluir o log | `backend/.../dto`, `RequestIdFilter.java` |
| **Segredos** | nenhum no repositório: variáveis do Render com `sync: false`, `database/.env` fora do Git, *secrets* do GitHub | `render.yaml`, `.gitignore` |
| **Container** | a imagem roda com usuário sem privilégios | `backend/Dockerfile` |
| **Banco** | privilégio mínimo e TLS | seção 1.7 |
| **HTTPS** | terminado pelo Render, com certificado gerenciado | `docs/deploy.md` |

**Limites conhecidos:** o token fica no `localStorage` do navegador (`frontend/src/services/sessao.js`), não há *refresh token*, revogação de token nem limite de tentativas de login, e a recuperação de senha tem só a tela, sem envio de e-mail (RF-002, plano B).

---

# 3. O que não existe ou está planejado

| Item | Situação | Motivo |
|---|---|---|
| Multi-tenant | **Não existe** | o sistema é single-tenant por decisão; a seção 1.2 descreve como seria |
| Front-end na Vercel | **Não existe** | a issue previa a Vercel, mas o front foi para o Render (Static Site) |
| Orquestrador de containers (Kubernetes e similares) | **Não existe** | a hospedagem é o Render, que não exige |
| Servidor de métricas, alertas e rastreamento | **Não existe** | só o Actuator expõe as métricas; ninguém as coleta |
| Alta disponibilidade, réplicas e cache | **Não existe** | uma instância da API e um banco, nos planos grátis |
| API oficial do WhatsApp | **Não existe** | fora do MVP; só o link `wa.me` |
| Recuperação de senha por e-mail | **Não existe** | só a tela (RF-002, plano B) |
| *Refresh token*, revogação de token e limite de tentativas de login | **Não existe** | fora do escopo do MVP |

---

# 4. Referências

| Assunto | Arquivos | Issues e PRs |
|---|---|---|
| Banco local e Docker | `database/docker-compose.yml`, `database/README.md` | PR #4 |
| Migrations e modelagem | `backend/src/main/resources/db/`, `docs/connect-crm-revisao-modelagem-banco.md` | PR #9, PR #19, PR #91 |
| Backup local | `database/scripts/backup.*`, `restaurar.*` | PR #28 |
| Usuário com privilégio mínimo | `database/scripts/criar-usuario-app.sql` | PR #103 |
| Back-end em camadas | `backend/src/main/java/br/com/lrrepresentacoes/connectcrm/` | PR #7 e os PRs de cada API |
| Autenticação JWT | `SecurityConfig.java`, `AuthService.java` | PR #64 |
| Observabilidade | `RequestIdFilter.java`, `application.yaml` | PR #102 |
| CI | `.github/workflows/ci.yml` | PR #13 |
| Deploy | `backend/Dockerfile`, `render.yaml`, `docs/deploy.md` | PR #63, issues #43 e #50, PR #109 |
| Backup de produção | `.github/workflows/backup-producao.yml`, `database/README.md` (seção "Backup de produção") | issue #97, PR #110 |
| Docker Compose completo | `docker-compose.yml`, `docs/docker-compose.md`, `frontend/Dockerfile`, `frontend/nginx.conf` | issue #95, PR #114 |
| Teste de sistema ponta a ponta | `e2e/`, `docs/plano-de-testes.md` (seção 6.11), job "Sistema (E2E)" em `.github/workflows/ci.yml` | PR #116, issue #99 |
