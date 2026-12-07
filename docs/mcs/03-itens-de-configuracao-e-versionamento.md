# MCS 03 — Itens de configuração e versionamento

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Manutenção e Configuração de Software (MCS)  
**Responsável:** João Pedro Carvalho Abdala  
**Versão de referência:** tag `v1.0.0` (commit `bc8fff6`, na `main`)  
**Data de consulta ao repositório:** 05/12/2026 (números de commits e PRs medidos na `release/v1.0.0`, commit `78b0427`)

## 1. Resumo

O Connect CRM é versionado em Git, no GitHub, como um monorepo que segue o Git Flow. As branches `main`, `develop` e `release/v1.0.0` são protegidas por um ruleset que exige PR com 1 aprovação, os 4 checks do CI e merge commit. O projeto tem duas baselines: a tag `v0.1.0` (03/11/2026) e a tag anotada `v1.0.0` (05/12/2026), o MVP.

## 2. Itens de configuração

Um item de configuração (IC) é todo artefato cuja mudança precisa ser controlada para o sistema poder ser reproduzido (IEEE 828). O responsável principal segue os papéis do [roadmap](../connect-crm-roadmap.md), seção 2.

| IC | Tipo | Onde está | Como é controlado | Responsável principal |
|---|---|---|---|---|
| Código do back-end | Código-fonte (Java 21, Spring Boot 4.1) | `backend/src/main/` | Git, PR com revisão e CI | Gabriel |
| Código do front-end | Código-fonte (React 19, Vite) | `frontend/src/` | Git, PR com revisão e CI (lint e build) | Yan |
| Migrations do banco (V1 a V3) | Esquema do banco (Flyway) | `backend/src/main/resources/db/migration/` | Git; migration aplicada nunca é editada ([AGENTS.md](../../AGENTS.md), seção 1) | João Pedro |
| Dados de teste e demonstração | Dados (perfil `dev`) | `backend/src/main/resources/db/dev/` | Git; só entram com o perfil `dev` | João Pedro |
| Testes automatizados | Código de teste | `backend/src/test/`, `e2e/` | Git e CI em todo PR | Equipe |
| Configuração da aplicação | Parâmetros | `application.yaml`, `application-dev.yaml` | Git; credenciais lidas de variáveis de ambiente | Gabriel |
| Ambiente local | Infraestrutura | `docker-compose.yml`, `database/docker-compose.yml`, `.env.example`, `database/.env.example` | Git; só os modelos `.env.example` são versionados | Gabriel |
| Segredos | Senhas e chave JWT | `.env`, `database/.env`, secrets do GitHub | Fora do Git (`.gitignore`) | Equipe |
| Build e dependências | Build | `backend/pom.xml`, `mvnw`, `frontend/package.json`, `package-lock.json` | Git | Gabriel |
| Pipelines | Automação | `.github/workflows/ci.yml`, `.github/workflows/backup-producao.yml` | Git | Gabriel |
| Implantação | Infraestrutura | `backend/Dockerfile`, `render.yaml`, [deploy.md](../deploy.md) | Git | Gabriel |
| Documentação | Documentos | `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/` | Git, PR com revisão | Equipe |
| Template de PR | Processo | `.github/pull_request_template.md` | Git | Gabriel |
| Regras de proteção | Processo | Ruleset `protecao-main-develop` | Configuração do GitHub, fora do Git | Gabriel (administrador) |

A ERS (especificação de requisitos) fica no Google Docs da equipe, fora do repositório, como avisa o [plano de testes](../plano-de-testes.md). Ela é um IC sem versão associada à release.

## 3. Git Flow

O fluxo está no [CONTRIBUTING.md](../../CONTRIBUTING.md), seção 1.

| Branch | Para que serve |
|---|---|
| `main` | Só versões fechadas, cada uma com tag |
| `develop` | Integração; todo PR de funcionalidade vai para ela |
| `tipo/descricao-curta` | Uma branch por issue, criada a partir da `develop` |
| `release/vX.Y.Z` | Fechamento de versão; só recebe correções, por PR ([processo-release.md](../processo-release.md)) |
| `hotfix/descricao-curta` | Correção urgente do que já está na `main` |

Situação em 05/12/2026: além das 3 branches protegidas, restam 4 branches no remoto.

| Branch | Situação |
|---|---|
| `docs/manual-usuario-readme` | PR #59 fechado sem merge; o manual entrou depois pelo PR #113 |
| `test/n2-teste-software` | Entrega da N2 de Teste de Software, sem PR |
| `atividade-k8s` | Atividade de Kubernetes, sem PR; nome fora do padrão `tipo/descricao` |
| `joaoabdala05-patch-1` | Criada por edição no site do GitHub, sem PR; nome fora do padrão |

As branches de funcionalidade já mergeadas foram apagadas, como pede o CONTRIBUTING (seção 4).

## 4. Conventional Commits

O formato é `tipo(escopo): descrição no imperativo`, em português ([CONTRIBUTING.md](../../CONTRIBUTING.md), seção 2).

| Verificação na `release/v1.0.0` | Resultado |
|---|---|
| Commits sem merge no padrão | 235 de 237 (99%) |
| Fora do padrão | O commit inicial criado pelo GitHub e o `fb42ce1`, um `Revert "fix(frontend): ..."` com a mensagem padrão do `git revert` |
| Títulos de PR no padrão | 74 de 74 |

Os 4 commits fora do padrão da `atividade-k8s` nunca entraram nas branches protegidas. A conferência do padrão é feita na revisão do PR; não há commitlint nem hook que a automatize.

## 5. SemVer e CHANGELOG

O projeto segue o [Versionamento Semântico](https://semver.org/lang/pt-BR/) e o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), conforme o [CHANGELOG.md](../../CHANGELOG.md).

- `MAIOR.MENOR.CORREÇÃO`; enquanto começa com 0, o sistema está em desenvolvimento.
- A `v1.0.0` é o MVP. O CHANGELOG tem a seção `[1.0.0] - 2026-12-05` (data ajustada no PR #131), com os PRs separados em *Adicionado*, *Alterado*, *Corrigido* e *Segurança*.
- As milestones `v0.2.0`, `v0.3.0` e `v0.4.0` foram entregues na `develop`, mas não receberam tag. Elas continuam abertas no GitHub.
- O `backend/pom.xml` ainda declara a versão `0.0.1-SNAPSHOT`, que não acompanha as tags.

## 6. Tags e releases

| Versão | Situação | Evidência |
|---|---|---|
| `v0.1.0` | Tag no merge do PR #56 na `main` (03/11/2026), com release publicada no GitHub | `git show v0.1.0`; aba *Releases* |
| `v1.0.0` | Tag anotada (*v1.0.0 — MVP*, criada por Gabriel Carvalho em 05/12/2026) no merge do PR #132, que levou a `release/v1.0.0` para a `main`. A release foi criada em 04/12 a partir da `develop`, logo depois do PR #128 | `git show v1.0.0`; [PR #132](https://github.com/connect-crm-lr/connect-crm/pull/132) |

A `v0.1.0` é uma tag leve (`git cat-file -t v0.1.0` retorna `commit`). A `v1.0.0` já seguiu o [processo-release.md](../processo-release.md), seção 6: é anotada (`git cat-file -t v1.0.0` retorna `tag`) e guarda autor, data e mensagem. A `v1.0.0` ainda não tem release publicada na aba *Releases* do GitHub, que o processo marca como opcional.

## 7. Proteção das branches

O ruleset `protecao-main-develop` foi criado em 07/10/2026 e atualizado em 04/12/2026. Ele vale para `main`, `develop` e `release/v1.0.0`.

| Regra | Configuração |
|---|---|
| Exclusão da branch | Bloqueada |
| Force push | Bloqueado |
| Pull request | Obrigatório, com 1 aprovação |
| Métodos de merge | Só merge commit |
| Checks obrigatórios | `Back-end (build e testes)`, `Back-end (imagem Docker)`, `Front-end (lint e build)` e `Sistema (E2E)` |
| Lista de bypass | Vazia |

Antes de 04/12, o ruleset não exigia os checks do CI e aceitava squash e rebase. O ajuste fez a regra do GitHub ficar igual ao que o CONTRIBUTING já pedia.

## 8. Controle de mudanças do banco

O banco muda só por migrations numeradas do Flyway, e o Hibernate roda com `ddl-auto: validate`.

| Migration | O que faz | Entrou na `develop` | Conformidade |
|---|---|---|---|
| `V1__criar_tabelas.sql` | Cria as 12 tabelas | 20/10, PR #9 | Editada só dentro do próprio PR, antes do merge |
| `V2__seed_inicial.sql` | Usuário inicial e tags de exemplo | 20/10, PR #9 | Sem edição |
| `V3__separar_cor_codigo_estoque.sql` | Separa cor e código no estoque | 30/11, PR #91 | Editada só dentro do próprio PR, antes do merge |

## 9. Pendências

| Pendência | Ação |
|---|---|
| PR da `release/v1.0.0` de volta para a `develop` | Falta trazer 1 commit (`702001c`, data do CHANGELOG) e depois apagar a branch de release ([processo-release.md](../processo-release.md), seção 7) |
| Release `v1.0.0` na aba *Releases* | Publicar com a seção `[1.0.0]` do CHANGELOG (opcional) |
| Milestones `v0.2.0` a `v0.4.0` abertas | Fechar e registrar que não tiveram tag |
| Versão do `pom.xml` | Ajustar para `1.0.0` |
| ERS fora do Git | Exportar em PDF para `docs/` |
| Branches fora do fluxo | Apagar a `joaoabdala05-patch-1`, a `docs/manual-usuario-readme` e as já mergeadas (`docs/ihc-maria-eduarda`, `docs/mcs-joao`, `fix/data-changelog-v1.0.0`); manter as de atividade de outras matérias com aviso no README |
| Autor com 3 nomes (`João Abdala`, `João Pedro Abdala`, `joaoabdala05`) | Criar `.mailmap` |

## 10. Referências

- [CONTRIBUTING.md](../../CONTRIBUTING.md), [CHANGELOG.md](../../CHANGELOG.md) e [processo-release.md](../processo-release.md).
- [AGENTS.md](../../AGENTS.md), seções 1 e 4.
- [PR #128 — registra a versão 1.0.0 no CHANGELOG](https://github.com/connect-crm-lr/connect-crm/pull/128).
- IEEE 828 — Configuration Management in Systems and Software Engineering.
- [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/), [SemVer](https://semver.org/lang/pt-BR/) e [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
