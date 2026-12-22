# Deploy — Connect CRM

Passo a passo para publicar o sistema. Issue de referência: [#43](https://github.com/connect-crm-lr/connect-crm/issues/43).

> [!IMPORTANT]
> **Hospedagem decidida (planos grátis):** API no **Render** (Web Service com Docker), front no **Render** (Static Site) e banco no **Neon**. O arquivo [`render.yaml`](../render.yaml), na raiz, descreve os dois serviços do Render (Blueprint). O sistema já está no ar com domínio próprio (seção [9. Domínio próprio](#9-domínio-próprio)); os endereços de produção estão na seção [7. Endereços](#7-endereços).

---

## 1. Como o sistema é publicado

| Peça | O que é | Onde está |
|---|---|---|
| **Banco** | PostgreSQL 17 no Neon (plano grátis) | painel do Neon |
| **API** | imagem Docker do Spring Boot, no Render (plano grátis: 512 MB e 0,1 CPU) | `backend/Dockerfile` e `render.yaml` |
| **Front** | arquivos estáticos gerados pelo Vite (`dist/`), no Render como Static Site | `frontend/` e `render.yaml` |

```
navegador ──► front (Static Site) ──VITE_API_URL──► API (Render) ──SPRING_DATASOURCE_URL──► Neon
                                      ◄── CORS_ALLOWED_ORIGINS ──┘
```

> Os planos grátis **dormem**: a API do Render dorme depois de 15 min sem requisição e o Neon, depois de 5 min sem conexão (seção 8).

## 2. Banco de dados (Neon)

1. No Neon, criar um projeto PostgreSQL 17 e escolher a região **AWS US East 1 (N. Virginia)**, a mesma da API no Render (`region: virginia` no `render.yaml`). Anotar o **host**, o **nome do banco**, o **usuário dono** e a senha.
2. O Neon oferece dois endereços para o mesmo banco:

   | Endereço | Como reconhecer | Para quê |
   |---|---|---|
   | **Direto** | `ep-xxxx.regiao.aws.neon.tech` | o **Flyway** (migrations) e o `psql` do script da seção 5 |
   | **Pooler** | `ep-xxxx-pooler.regiao.aws.neon.tech` | não usar nas migrations |

   O Flyway precisa da conexão **direta**, sem `-pooler`. Toda conexão usa `sslmode=require`.
3. **Não** criar tabelas à mão: o Flyway cria tudo quando a API sobe (V1 = 12 tabelas, V2 = usuário inicial e tags de exemplo, V3 = cor e código separados no estoque).
4. A senha do usuário inicial da V2 é **só de desenvolvimento**. Depois do primeiro deploy, ela precisa ser trocada (seção 2.1).
5. O usuário dono só é usado nas migrations. Para o dia a dia da API, crie o usuário de privilégio mínimo (seção 5, etapa 2).

### 2.1 Trocar a senha do usuário inicial

O MVP não tem tela nem endpoint para trocar a senha (fica para uma versão futura). A troca é feita direto no banco da hospedagem, gravando o **hash BCrypt** da senha nova, nunca a senha em texto. A migration V2 **não** é editada: ela continua com a senha de desenvolvimento, e só o banco do servidor recebe a nova.

1. **Gerar o hash da senha nova.** Com o Docker Desktop aberto, em qualquer pasta:

   ```bash
   docker run --rm httpd:2.4-alpine htpasswd -nbBC 10 revendedor 'SENHA_NOVA'
   ```

   Troque `SENHA_NOVA` pela senha escolhida, **entre aspas simples** (funciona igual no Git Bash e no PowerShell). A saída é uma linha assim:

   ```
   revendedor:$2y$10$...
   ```

   O hash é **tudo depois de `revendedor:`**: começa com `$2y$10$` e tem 60 caracteres. É BCrypt com custo 10, o mesmo do `BCryptPasswordEncoder` da API, que confere hashes `$2a$`, `$2b$` e `$2y$`. A senha digitada fica no histórico do terminal: feche o terminal depois, ou limpe o histórico.

2. **Gravar no banco da hospedagem**, pelo console SQL do serviço (ou `psql` conectado nele):

   ```sql
   UPDATE usuario SET senha_hash = '<hash>' WHERE email = 'revendedor@lrrepresentacoes.com.br';
   ```

   A resposta precisa ser `UPDATE 1`. `UPDATE 0` = e-mail digitado errado.

   > Cuidado com o `$` do hash: dentro de aspas simples no SQL ele é texto comum, mas num `psql -c "..."` com aspas **duplas** o terminal troca `$2y`, `$10`... por variáveis vazias e grava um hash quebrado. Use o console SQL ou o `psql` interativo.

3. **Conferir:** o `POST /auth/login` (seção 3.2), apontando para o endereço da API publicada, devolve 200 com a senha nova e 401 com a antiga.

4. Entregar a senha nova ao revendedor por um canal privado. Ela não vai para o repositório, issues, PRs nem para o Obsidian.

## 3. API (back-end)

### 3.1 Variáveis de ambiente

Configurar **no painel do Render**, nunca no repositório. As marcadas com *Blueprint* o `render.yaml` já declara, e o Render pergunta o valor ao criar o Blueprint:

| Variável | Exemplo | Para quê |
|---|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://ep-xxxx.regiao.aws.neon.tech/neondb?sslmode=require` | *Blueprint.* URL JDBC completa do Neon, pelo endereço **direto** (sem `-pooler`) e com `sslmode=require` |
| `POSTGRES_USER` | *(usuário dono do Neon)* | *Blueprint.* usuário do banco; na etapa 1 é o dono |
| `POSTGRES_PASSWORD` | *(senha do dono)* | *Blueprint.* senha do usuário acima |
| `JWT_SECRET` | *(chave gerada, ver abaixo)* | *Blueprint.* **obrigatória**: chave que assina o token de login. Sem ela, ou com menos de 32 caracteres, a API não sobe |
| `CORS_ALLOWED_ORIGINS` | `https://connectcrmlr.com.br,https://www.connectcrmlr.com.br,https://connect-crm-front.onrender.com` | *Blueprint.* endereços do front publicado, **sem barra no final**, separados por vírgula. Em produção são as 3 origens do exemplo: o domínio próprio, o `www` e o `.onrender.com` do front (seção 9) |
| `PORT` | `10000` | o Render define sozinho; sem ela, a API usa 8080 |
| `JAVA_TOOL_OPTIONS` | `-XX:MaxRAMPercentage=75` | já vem na imagem (a JVM usa até 75% dos 512 MB); só defina para trocar |
| `LOGIN_LIMITE_CABECALHO_IP` | `CF-Connecting-IP` | *Blueprint, já com o valor.* cabeçalho de onde a API lê o **IP real** do cliente no limite de tentativas de login (explicação abaixo). **Não deixe vazia em produção** |
| `JWT_EXPIRACAO_HORAS` | `8` | opcional, quantas horas o login vale; sem ela, 8 |
| `SPRING_DATASOURCE_USERNAME` e `SPRING_DATASOURCE_PASSWORD` | `connectcrm_app` e a senha dele | **só na etapa 2** (seção 5): usuário da aplicação, sem permissão de alterar a estrutura |
| `SPRING_FLYWAY_USER` e `SPRING_FLYWAY_PASSWORD` | usuário dono e a senha dele | **só na etapa 2**: o Flyway continua com o dono |
| `SPRING_FLYWAY_URL` | `jdbc:postgresql://ep-xxxx.regiao.aws.neon.tech/neondb?sslmode=require` | só se `SPRING_DATASOURCE_URL` usar o endereço `-pooler`: o Flyway precisa do direto |

- **`JWT_SECRET` do servidor:** gere uma chave nova só para a hospedagem, **diferente** da que está no seu `database/.env` local, e não a coloque em nenhum arquivo do repositório:

  ```bash
  openssl rand -base64 48
  ```

  (O Git Bash do Windows já traz o `openssl`.) A saída tem 64 caracteres, acima do mínimo de 32 exigido pela assinatura HS256. Trocar a chave depois desloga todo mundo: os tokens antigos deixam de valer.

- **`LOGIN_LIMITE_CABECALHO_IP` (IP real no limite de login):** a API limita as falhas de `POST /auth/login` (5 por IP + e-mail e 20 por IP, em 15 minutos; `docs/arquitetura-e-infraestrutura.md`, seção 2.11). Atrás do proxy do Render, toda conexão chega à API do endereço do proxy, e o IP do cliente só vem num cabeçalho.
  - **Por que `CF-Connecting-IP`:** o Render passa pelo Cloudflare, que escreve esse cabeçalho em toda requisição e descarta o valor que o cliente tenha mandado, então ele não pode ser forjado de fora. O `X-Forwarded-For` não serve: o cliente manda o que quiser, e o primeiro valor da lista seria o forjado.
  - **Se ficar vazia:** a API ignora todos os cabeçalhos e usa o endereço da conexão, que em produção é sempre o do proxy. O limite por IP passa a valer para **todos juntos**: 20 falhas em 15 minutos, de quem for, bloqueiam o login de todo mundo (inclusive o seu). O limite por IP + e-mail continua certo.
  - **Se estiver com o nome errado ou o cabeçalho não chegar:** a API cai no mesmo comportamento da variável vazia.
  - **Só defina** onde a API recebe tráfego apenas pelo proxy. Em desenvolvimento local, deixe vazia (o `docker-compose.yml` e o `npm run dev` falam direto com a API).
  - **Conferir antes de publicar:** no painel do Render, serviço `connect-crm-api` > *Environment*, a variável `LOGIN_LIMITE_CABECALHO_IP` precisa aparecer com o valor `CF-Connecting-IP`. Se o serviço já existia, confira depois da sincronização do Blueprint. Depois do deploy, erre a senha 5 vezes seguidas de um aparelho seu: o log da API mostra "Limite de falhas de login atingido: ip=..." e o IP precisa ser o **seu**, não um endereço do proxy (e o mesmo IP para qualquer pessoa seria sinal de que a variável não está valendo). Depois, entre com a senha certa de outro aparelho ou rede para confirmar que só o seu IP ficou bloqueado.
- **Neon exige SSL:** por isso o Blueprint usa a URL completa em `SPRING_DATASOURCE_URL`, com `?sslmode=require`, em vez de `POSTGRES_HOST`/`POSTGRES_PORT`/`POSTGRES_DB` (estas servem para o banco local). Usuário e senha continuam em `POSTGRES_USER` e `POSTGRES_PASSWORD`.
- **Nunca** ativar o perfil `dev` em produção (não defina `SPRING_PROFILES_ACTIVE`). O perfil `dev` grava os dados de teste da `db/dev`.
- **Health check:** o Render confere `GET /actuator/health/liveness`, que responde sem token e **não consulta o banco**, então a checagem não acorda o Neon. O `GET /actuator/health` continua conferindo o banco (para usuário logado, mostra os componentes). Os outros endpoints do Actuator (`info`, `metrics`, `prometheus`) exigem token.
- **Conexões:** o pool da API tem no máximo 5 conexões e nenhuma ociosa guardada, para o Neon conseguir dormir com a API ligada.

### 3.2 Construir e rodar a imagem

Na pasta `backend/`:

```bash
docker build -t connect-crm-backend .
```

Testar a imagem no próprio computador, usando o banco do `database/` (Docker Desktop no Windows/Mac):

```bash
docker run --rm -p 8080:8080 \
  -e POSTGRES_HOST=host.docker.internal \
  -e POSTGRES_PORT=5432 \
  -e POSTGRES_DB=connect_crm \
  -e POSTGRES_USER=connectcrm \
  -e POSTGRES_PASSWORD=<senha do database/.env> \
  -e CORS_ALLOWED_ORIGINS=http://localhost:5173 \
  -e JWT_SECRET=<JWT_SECRET do database/.env> \
  connect-crm-backend
```

(No PowerShell, troque `\` por `` ` `` no fim das linhas. Se o banco local usa a porta 5433, informe `POSTGRES_PORT=5433`.)

Para conferir:

1. O log mostra o Flyway aplicando as migrations e `Started ConnectCrmApplication`.
2. O login com o usuário inicial da V2 devolve o token:

   ```bash
   curl -X POST http://localhost:8080/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"revendedor@lrrepresentacoes.com.br","senha":"<senha do usuário inicial>"}'
   ```

   No PowerShell:

   ```powershell
   Invoke-RestMethod -Method Post -Uri http://localhost:8080/auth/login -ContentType 'application/json' `
     -Body '{"email":"revendedor@lrrepresentacoes.com.br","senha":"<senha do usuário inicial>"}'
   ```

   Resposta esperada (200):

   ```json
   {"token":"eyJ...","tipo":"Bearer","expiraEmSegundos":28800,"nome":"Revendedor LR"}
   ```

   `expiraEmSegundos` é o `JWT_EXPIRACAO_HORAS` em segundos (8 h = 28800).

> Toda rota fora de `/auth/**` exige o cabeçalho `Authorization: Bearer <token>`. Por isso, abrir `http://localhost:8080/tags` no navegador responde **401** com `"mensagem":"Faça login para continuar"`. Esse 401 em JSON também mostra que a API está no ar: quem respondeu foi o Spring Security da aplicação, não um erro do servidor.

> O build da imagem pula os testes (`-DskipTests`) porque eles precisam do PostgreSQL. Os testes rodam no CI em todo PR, e o CI também confere se a imagem continua construindo (job **Back-end (imagem Docker)**).

## 4. Front-end

O front é um **Static Site do Render**, declarado no `render.yaml`:

1. **Variável** (o Render pergunta o valor ao criar o Blueprint):

   | Variável | Exemplo |
   |---|---|
   | `VITE_API_URL` | `https://api.connectcrmlr.com.br` |

   Em produção, a API responde no domínio próprio (seção 9). O endereço `https://connect-crm-api.onrender.com` continua respondendo.

   O `NODE_VERSION` (24, igual ao CI) já vem no Blueprint.

2. **Build**, com a pasta `frontend/` como raiz: `npm ci && npm run build`. Pasta publicada: **`dist`** (`frontend/dist`).

3. **Rotas do React:** o Blueprint já tem o *rewrite* de `/*` para `/index.html`. Sem ele, recarregar a página em `/clientes` dá erro 404.

> O Vite grava o `VITE_API_URL` no código **na hora do build**. Mudou o endereço da API? Faça um build novo do front. No Render, depois de alterar a variável no serviço do front (*Environment*), use **Save, rebuild, and deploy**: só salvar não refaz o build, e o front continuaria chamando o endereço antigo.
>
> Em desenvolvimento não é preciso configurar nada: sem a variável, o front usa `http://localhost:8080` (ver `frontend/.env.example`). O endereço fica em `frontend/src/services/api.js`, junto com a função `chamarApi`, que as telas vão usar quando forem ligadas à API. Ela envia o token do login no cabeçalho `Authorization` e, se a API responder 401, apaga o login salvo (o token é guardado só por `frontend/src/services/sessao.js`).

## 5. Ordem do primeiro deploy

O deploy tem **2 etapas**: primeiro tudo roda com o usuário **dono** do banco (ele cria as tabelas); depois a API passa a usar o usuário de **privilégio mínimo**.

### Etapa 1: tudo com o usuário dono

1. Criar o projeto no Neon e anotar o endereço **direto** e o usuário dono (seção 2).
2. No Render, criar o Blueprint a partir do `render.yaml` (*New > Blueprint*). Preencher:
   - `SPRING_DATASOURCE_URL`: URL JDBC direta do Neon, com `?sslmode=require`;
   - `POSTGRES_USER` e `POSTGRES_PASSWORD`: o usuário dono e a senha;
   - `JWT_SECRET`: a chave gerada (seção 3.1);
   - `CORS_ALLOWED_ORIGINS`: qualquer valor por enquanto;
   - `LOGIN_LIMITE_CABECALHO_IP`: já vem preenchida com `CF-Connecting-IP`; só confira no painel que o valor está lá (seção 3.1);
   - `VITE_API_URL`: o endereço que a API vai ter (`https://connect-crm-api.onrender.com`, se o nome do serviço não mudar). Com o domínio próprio já configurado (seção 9), use `https://api.connectcrmlr.com.br`.
3. Esperar a API subir. O log mostra o Flyway aplicando as migrations (V1, V2 e V3) e `Started ConnectCrmApplication`. O Render só considera o deploy pronto quando o `GET /actuator/health/liveness` responde 200.
4. Voltar na API e colocar em `CORS_ALLOWED_ORIGINS` o endereço real do front. O Render reinicia a API.
5. Conferir os critérios da seção 6.
6. Trocar a senha do usuário inicial (seção 2.1) e conferir o login com a senha nova.

### Etapa 2: usuário da aplicação com privilégio mínimo

Só depois de a etapa 1 funcionar (as tabelas já existem):

1. Rodar `database/scripts/criar-usuario-app.sql` no Neon, **pelo endereço direto**, conectado como o dono. O passo a passo (psql, senha, o que fazer se o role já existir) está em [database/README.md](../database/README.md#usuário-da-aplicação-privilégio-mínimo).
2. No Render, na API, definir **as quatro variáveis juntas** e salvar:

   | Variável | Valor |
   |---|---|
   | `SPRING_DATASOURCE_USERNAME` | `connectcrm_app` |
   | `SPRING_DATASOURCE_PASSWORD` | a senha escolhida no passo 1 |
   | `SPRING_FLYWAY_USER` | o mesmo usuário dono da etapa 1 |
   | `SPRING_FLYWAY_PASSWORD` | a senha do dono |

   Se `SPRING_DATASOURCE_URL` usar o endereço `-pooler`, defina também `SPRING_FLYWAY_URL` com o endereço direto.

   > **As quatro juntas.** Só com as duas do datasource, o Flyway tentaria rodar as migrations com o `connectcrm_app` e a API não sobe. Só com as do Flyway, ou sem nenhuma, a API continua rodando como dono **sem nenhum aviso**.

3. Esperar a API reiniciar e **conferir que ela usa o usuário novo**. No SQL Editor do Neon (conectado como o dono):

   ```sql
   SELECT usename, count(*) FROM pg_stat_activity WHERE datname = current_database() GROUP BY usename;
   ```

   A API aparece como `connectcrm_app`. Se só aparecer o dono, alguma das quatro variáveis não foi salva.
4. Conferir o login e uma tela com dados (por exemplo, Clientes).
5. Depois de **restaurar um backup**, rode o script da etapa 2 de novo.

## 6. Critérios de aceitação da issue #43

- [ ] Front e API acessíveis por um endereço público.
- [ ] O Flyway criou as tabelas no banco do servidor: o log da API mostra as migrations V1, V2 e V3 aplicadas.
- [ ] O front publicado consegue chamar a API: no navegador, aba *Rede* (F12), as chamadas para a API respondem sem erro de CORS.
- [ ] Nenhuma senha no repositório (`git grep -i password` só encontra nomes de variáveis).
- [ ] Etapa 2 concluída: a API roda como `connectcrm_app` (consulta da seção 5) e o login e as telas continuam funcionando.

## 7. Endereços

| Item | Valor |
|---|---|
| Hospedagem escolhida | Render (API e front, plano grátis) e Neon (banco, plano grátis) |
| Domínio | `connectcrmlr.com.br`, registrado no Registro.br (seção 9) |
| Front | https://connectcrmlr.com.br e https://www.connectcrmlr.com.br (também responde em https://connect-crm-front.onrender.com) |
| API | https://api.connectcrmlr.com.br (também responde em https://connect-crm-api.onrender.com) |

## 8. Cuidados

- **Planos gratuitos que "dormem":** a API do Render dorme depois de 15 min sem requisição e o Neon, depois de 5 min sem conexão. A primeira chamada depois disso acorda os dois e pode levar dezenas de segundos (a API sobe e, em seguida, abre a conexão com o banco). Antes de uma apresentação ou do teste com o usuário (issue 5.3), abra o sistema alguns minutos antes. O health check do Render usa o liveness, que não consulta o banco: ele não impede o Neon de dormir.
- **Manter a API acordada (cron-job.org):** crie um job gratuito no [cron-job.org](https://cron-job.org) que chama `GET https://api.connectcrmlr.com.br/actuator/health/liveness` **a cada 10 minutos, 24 horas por dia, todos os dias** (expressão `*/10 * * * *`), no fuso de Brasília (America/Sao_Paulo). Assim a API não dorme, e o Neon continua dormindo, porque o liveness não consulta o banco.
  - **Por que 24 horas e não só o horário de uso:** com o job restrito a um horário, a API dormia fora dele. Nessa hora o Render devolve uma página própria dele (de serviço acordando) em vez da resposta da API; o cron-job.org registrava essa resposta como falha ("output too large") e **desativou o job sozinho depois de 25 falhas seguidas**.
  - **Custo:** 24 h x 31 dias = cerca de 744 h por mês, dentro das 750 h grátis do Render, **desde que não haja outro serviço grátis no mesmo workspace do Render** (as horas são somadas por workspace; com um segundo serviço grátis a cota estoura).
  - Se um dia o job aparecer como desativado no cron-job.org, reative-o e confira o endereço chamado.
- **Limite do Neon:** o plano grátis tem 100 CU-h por mês de computação. Um banco que fica acordando o tempo todo gasta essa cota mais rápido.
- **Backup:** os scripts de `database/scripts/` funcionam com o banco local do Docker. No servidor, use os recursos de restauração do próprio Neon ou rode o `pg_dump` pelo endereço direto. Depois de restaurar, rode de novo o script do usuário da aplicação (seção 5, etapa 2).
- **Dados de teste:** produção começa só com a V1, a V2 e a V3. Nada da `db/dev` vai para o servidor.

## 9. Domínio próprio

O sistema responde em um domínio próprio. Os endereços `.onrender.com` continuam funcionando.

| Item | Endereço |
|---|---|
| Front | https://connectcrmlr.com.br e https://www.connectcrmlr.com.br |
| API | https://api.connectcrmlr.com.br |

1. **Registro:** o domínio `connectcrmlr.com.br` está registrado no Registro.br.
2. **DNS, em modo avançado** (o Registro.br não aceita `@` nem CNAME na raiz do domínio):

   | Tipo | Nome | Valor |
   |---|---|---|
   | A | *(raiz, o próprio domínio)* | `216.24.57.1` |
   | CNAME | `www` | `connect-crm-front.onrender.com` |
   | CNAME | `api` | `connect-crm-api.onrender.com` |

3. **Render:** cada domínio é adicionado no serviço certo, em *Settings > Custom Domains*, e depois **verificado** (*Verify*), o que só funciona quando o DNS já propagou:
   - no **front** (Static Site): `connectcrmlr.com.br` e `www.connectcrmlr.com.br`;
   - na **API** (Web Service): `api.connectcrmlr.com.br`.

   O HTTPS (certificado) é automático depois da verificação.
4. **CORS da API:** `CORS_ALLOWED_ORIGINS` com as 3 origens do front, sem barra no final e separadas por vírgula: `https://connectcrmlr.com.br`, `https://www.connectcrmlr.com.br` e `https://connect-crm-front.onrender.com` (seção 3.1). Sem a origem nova, o navegador bloqueia as chamadas do domínio próprio por CORS.
5. **Front:** `VITE_API_URL` = `https://api.connectcrmlr.com.br`. Como o endereço entra no código na hora do build, depois de alterar a variável use **Save, rebuild, and deploy** no serviço do front (seção 4).
6. **cron-job.org:** o job passa a chamar o domínio novo da API, 24 horas por dia, a cada 10 minutos (`*/10 * * * *`); o motivo está na seção 8.
