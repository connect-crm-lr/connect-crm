# MCS 05 — Auditoria de configuração e testes de regressão

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Manutenção e Configuração de Software (MCS)  
**Responsável:** João Pedro Carvalho Abdala  
**Versão de referência:** tag `v1.0.0` (commit `bc8fff6`, na `main`)  
**Data da auditoria:** 05/12/2026, sobre a `release/v1.0.0` em `78b0427`, com a tag conferida no mesmo dia (a primeira rodada, sobre a `develop` em `e5dd0aa`, foi em 01/12/2026)

## 1. Resumo

A `release/v1.0.0` está organizada, padronizada e pronta para manutenção. A primeira rodada da auditoria (01/12) encontrou 23 não conformidades, 2 delas graves. Na segunda rodada (05/12), 8 estavam resolvidas, incluindo as 2 graves: o CI passou a ser obrigatório e a tag anotada `v1.0.0` foi criada na `main`. Restam 14 abertas ou parciais, 7 médias e 7 leves, nenhuma bloqueante, e a NC-11 ficou registrada como lição. A suíte de regressão roda em 4 checks obrigatórios do CI e já pegou um defeito real antes do merge (seção 6).

## 2. Preparação

A auditoria segue o roteiro da atividade de auditoria da disciplina: checklist em 7 blocos, auditoria funcional e física, e classificação de cada problema como Grave (compromete funcionamento ou manutenção), Médio (dificulta o entendimento) ou Leve (melhoria recomendada). A norma de referência é a IEEE 828.

| Item | Definição |
|---|---|
| Responsável pela auditoria | João Pedro Carvalho Abdala |
| Fonte técnica do repositório | Gabriel Carvalho de Oliveira, administrador do GitHub |
| Objeto | Repositório `connect-crm-lr/connect-crm` e configuração do GitHub (ruleset, PRs, issues, milestones, releases e CI) |
| Base auditada | `release/v1.0.0` em `78b0427`; baseline anterior: tag `v0.1.0` |
| Método | Git, API do GitHub e leitura dos documentos; comandos no Anexo A |

## 3. Checklist de auditoria

| Bloco | Pergunta | Resposta | Evidência |
|---|---|---|---|
| 1. Estrutura | Existe organização clara de pastas? | Sim | Monorepo `backend/`, `frontend/`, `database/`, `e2e/`, `docs/`, `.github/` |
| 1. Estrutura | Há código duplicado em locais diferentes? | Não encontrado | Só o `api.js` chama a API; não há ferramenta que meça duplicação |
| 2. Qualidade | Nomes são claros e métodos têm responsabilidade única? | Sim | Camadas Controller → Service → Repository ([04](04-qualidade-e-documentacao-tecnica.md), seção 2) |
| 2. Qualidade | O código está modularizado? | Sim, com ressalva | Telas grandes no front-end, como `Clientes.jsx` com 560 linhas |
| 2. Qualidade | Existe código morto? | Não encontrado | Nenhum `TODO` ou `FIXME`; comentários revisados no PR #123 |
| 3. Padronização | Existe padrão de nomenclatura e de comentários? | Sim | [AGENTS.md](../../AGENTS.md), seção 5; [CONTRIBUTING.md](../../CONTRIBUTING.md), seção 8 |
| 3. Padronização | O estilo é verificado? | Sim no front-end; não no back-end | ESLint no CI; nenhum formatador Java |
| 4. Versionamento | Commits têm mensagens claras? | Sim | 235 de 237 no padrão Conventional Commits |
| 4. Versionamento | Branches são usadas corretamente? | Sim, com exceções | 4 branches fora do fluxo ([03](03-itens-de-configuracao-e-versionamento.md), seção 3) |
| 4. Versionamento | Existe evidência de trabalho colaborativo? | Sim | 74 PRs; 71 de 72 mergeados tiveram aprovação de outro integrante |
| 5. Documentação | Existe README e ele explica como rodar? | Sim | [README.md](../../README.md) e [docker-compose.md](../docker-compose.md) |
| 5. Documentação | Existe documentação técnica? | Sim, com ressalva | Falta OpenAPI; `frontend/README.md` é o texto do template |
| 6. Build e execução | O sistema roda sem erro? | Sim | Último CI da `develop` verde; sistema publicado em https://connectcrmlr.com.br |
| 6. Build e execução | Existe automação? | Sim | CI com 4 jobs, Docker Compose, Dockerfile, backup diário de produção |
| 7. Manutenibilidade | Outro desenvolvedor conseguiria dar manutenção? | Sim | `AGENTS.md`, `CONTRIBUTING.md`, 325 testes e 2 testes de sistema |
| 7. Manutenibilidade | Alterações seriam fáceis ou perigosas? | Fáceis | Regressão automática no back-end e no fluxo completo (E2E) |

## 4. Auditoria funcional

A auditoria funcional verifica se o sistema atende aos requisitos. A rastreabilidade requisito → caso de teste → código está no [plano de testes](../plano-de-testes.md).

| Verificação | Resultado | Fonte |
|---|---|---|
| Casos do plano executados e aprovados | 100 de 101 executados, 100 aprovados (meta do TAP: 90%) | [relatorio-execucao-testes.md](../relatorio-execucao-testes.md) |
| Testes de sistema (E2E) | CT-SIS-01 e CT-SIS-02 automatizados no Playwright, fora da contagem de 101 | [plano de testes](../plano-de-testes.md), seção 6.11 |
| Aceitação com o usuário | SUS 90 (meta acima de 80); 5 de 5 tarefas concluídas | [teste-aceitacao.md](../teste-aceitacao.md) |
| Avaliação heurística | Feita em 03/12 (issue #34 fechada); 3 dos 4 problemas de gravidade 3 corrigidos no PR #122 | [avaliacao-heuristica.md](../avaliacao-heuristica.md) |
| Defeito da ficha do cliente (issue #101) | Corrigido no PR #106 (02/12) | Issue #101 fechada |

O relatório de execução ainda não registra dois fatos posteriores a ele: a avaliação heurística (CT-RNF001-01), que aparece como "não executada", e a correção da issue #101.

## 5. Auditoria física

A auditoria física verifica se os artefatos e as versões estão corretos.

| Verificação | Resultado | Situação |
|---|---|---|
| Os ICs do [03](03-itens-de-configuracao-e-versionamento.md) existem na base auditada | Todos encontrados | Conforme |
| Existe branch de release protegida | `release/v1.0.0`, com o mesmo ruleset da `main` e da `develop` | Conforme |
| CHANGELOG corresponde aos PRs | Seção `[1.0.0]` com os PRs da versão | Conforme |
| Migrations aplicadas não foram editadas | V1 a V3 sem edição depois do merge | Conforme |
| Segredos fora do repositório | Nenhum `.env` no histórico; backup de produção criptografado (PR #110) | Conforme |
| Tag da versão | `v1.0.0` anotada, no commit `bc8fff6` da `main` (merge do PR #132) | Conforme |
| Release de volta na `develop` | Falta 1 commit da release na `develop` (`702001c`) | Pendente |
| Versão do artefato | `pom.xml` em `0.0.1-SNAPSHOT` | Não conforme |
| ERS sob controle de configuração | Fica no Google Docs, sem versão associada | Não conforme |

## 6. Testes de regressão

O teste de regressão confirma que uma mudança não quebrou o que já funcionava. No Connect CRM, a regressão é feita pelos 4 jobs do CI, obrigatórios para o merge em `main`, `develop` e `release/v1.0.0`.

| Job | Testes | O que protege |
|---|---|---|
| `Back-end (build e testes)` | 325 métodos em 40 classes: 135 de service, 79 de controller, 73 de integração, 25 de configuração e 13 de DTO e exceções | Regras de negócio, rotas, transações e concorrência no PostgreSQL real |
| `Back-end (imagem Docker)` | Build da imagem | A API continua empacotável para o deploy |
| `Front-end (lint e build)` | ESLint e build | O front-end continua compilando sem erro de lint |
| `Sistema (E2E)` | 2 testes Playwright (CT-SIS-01 e CT-SIS-02) | O fluxo completo do revendedor, com banco, API e front no Docker Compose |

Entre as 100 últimas execuções de workflows do repositório, 97 são do CI: 85 passaram, 4 falharam e 8 foram canceladas (um push novo cancela a execução anterior). Na primeira rodada, os 49 PRs mergeados com CI estavam verdes no merge; desde 04/12, o ruleset impede o merge com CI vermelho.

### Exemplo real: regressão pega pelo CI

Em 15/11/2026, o PR #73 (*feat(dashboard): API do painel inicial*) falhou no job `Back-end (build e testes)`:

```text
DashboardIntegrationTest.somarVendasEntre_ignoraCanceladosEPedidosForaDoMes
expected: 150.50
 but was: 450.50
```

| Momento | O que aconteceu | Evidência |
|---|---|---|
| 15/11, 00:19 (UTC) | O teste falhou: a soma das vendas do mês incluiu pedidos que deveriam estar fora do período | Execução 43657603788, commit `fb4e7ec` |
| 15/11, 15:32 (UTC) | Falhou de novo, com o mesmo erro, depois de trazer a `develop` | Execução 43730496156, commit `fcc7c82` |
| 15/11, 15:36 (UTC) | Causa: o runner do CI roda em UTC, e o sistema e o banco usam `America/Sao_Paulo`. Com 3 horas de diferença, pedidos perto da virada do mês caíam no mês errado. A correção fixou o fuso no CI | Commit `e5105da`, *ci: roda os testes do back-end no fuso America/Sao_Paulo* |
| 15/11, 15:38 (UTC) | CI verde; o PR #73 foi mergeado às 15:40 | Execução com o commit `7b00931` |

Sem o teste de integração rodando no CI, o painel teria entrado na `develop` mostrando vendas do mês erradas perto da virada do mês.

## 7. Não conformidades

A tabela mostra a situação das 23 não conformidades da primeira rodada (01/12), conferidas de novo em 05/12.

| ID | Não conformidade | Classe | Situação em 05/12 | Evidência ou ação |
|---|---|---|---|---|
| NC-01 | Nenhuma baseline desde a `v0.1.0` | Grave | Resolvida | Tag `v1.0.0` na `main` em 05/12 (PR #132) |
| NC-08 | CI não era verificação obrigatória | Grave | Resolvida | Ruleset exige os 4 checks desde 04/12 |
| NC-02 | CHANGELOG com 3 de 35 PRs | Médio | Resolvida | Seção `[1.0.0]` completa (PR #128) |
| NC-11 | PR #74 mergeado sem aprovação, por branches empilhadas | Médio | Registrada | Não empilhar branches de PR sem revisar a de baixo |
| NC-18 | Faltava documentação da API | Médio | Parcial | Rotas na seção 2.4 do documento de arquitetura; falta OpenAPI |
| NC-19 | Faltava documento de arquitetura | Médio | Resolvida | PR #111 |
| NC-23 | Defeito da ficha do cliente (issue #101) | Médio | Resolvida | PR #106 |
| NC-10 | Sem validação automática da mensagem de commit | Médio | Aberta | commitlint no CI |
| NC-15 | Back-end sem lint, análise estática e cobertura | Médio | Aberta | JaCoCo e Checkstyle |
| NC-16 | Front-end sem testes | Médio | Parcial | E2E cobre o fluxo principal (PRs #116 e #125); faltam testes de componente |
| NC-22 | ERS fora do controle de configuração | Médio | Aberta | Exportar em PDF para `docs/` |
| NC-17 | Telas grandes, com modais no mesmo arquivo | Médio | Aberta | `Clientes.jsx` passou de 507 para 560 linhas |
| NC-12 | Template e `Closes #` ausentes em parte dos PRs | Médio | Melhorou | Template em 59 de 74 PRs; `Closes #` em 49 de 74 |
| NC-09 | Ruleset aceitava squash e rebase | Leve | Resolvida | Só merge commit desde 04/12 |
| NC-20 | Manual do usuário fora da `develop` | Leve | Resolvida | PR #113 |
| NC-03 | Tag `v0.1.0` leve | Leve | Resolvida | A `v1.0.0` é anotada; a `v0.1.0` fica como registro histórico |
| NC-04 | Milestones `v0.2.0` a `v0.4.0` abertas | Leve | Aberta | Fechar as milestones |
| NC-05 | `pom.xml` em `0.0.1-SNAPSHOT` | Leve | Aberta | Ajustar para `1.0.0` |
| NC-06 | Branches fora do fluxo | Leve | Aberta | 4 branches ([03](03-itens-de-configuracao-e-versionamento.md), seção 3) |
| NC-07 | Autor com 3 nomes, sem `.mailmap` | Leve | Aberta | Criar `.mailmap` |
| NC-13 | Label de manutenção em poucos PRs | Leve | Melhorou | De 6 de 54 para 24 de 74 PRs |
| NC-14 | Sem `CODEOWNERS` e templates de issue | Leve | Aberta | Criar em `.github/` |
| NC-21 | Documentos desatualizados | Leve | Parcial | Índice do README atualizado; faltam `frontend/README.md` e `AGENTS.md`, seção 7.1 |

Resultado: 8 resolvidas (NC-01, NC-02, NC-03, NC-08, NC-09, NC-19, NC-20 e NC-23), 1 registrada como lição (NC-11) e 14 abertas, parciais ou com avanço. Nenhuma delas impediu a release `v1.0.0`.

Achado novo desta rodada: o [relatório de execução dos testes](../relatorio-execucao-testes.md) não foi atualizado com a avaliação heurística nem com a correção da issue #101 (Leve).

## 8. Conferência após a v1.1.0 (08/12/2026)

Conferência dos itens de configuração depois da release `v1.1.0` (PR #147, merge `2681215` na `main` em 06/12/2026). Só entram aqui os itens verificáveis pelo Git e pelos arquivos do repositório; as não conformidades que dependem da configuração do GitHub (milestones, ruleset, templates) ficam para a próxima rodada.

| Item | Situação em 08/12 | Evidência |
|---|---|---|
| NC-05 — `pom.xml` em `0.0.1-SNAPSHOT` | Resolvida | `backend/pom.xml` na versão `1.1.0` (PR #146) |
| Release `v1.0.0` de volta na `develop` (auditoria física) | Resolvida | `git log origin/develop..origin/release/v1.0.0` sem commits |
| Release `v1.1.0` de volta na `develop` | Não se aplica | A `release/v1.1.0` aponta para `b24abd9`, que já está na `develop`; a `main` e a `develop` têm a mesma árvore de arquivos, e só o commit de merge `2681215` falta na `develop` |
| Relatório de execução sem a avaliação heurística e a correção da issue #101 (achado da 2ª rodada) | Resolvida | [relatorio-execucao-testes.md](../relatorio-execucao-testes.md) atualizado: CT-RNF001-01 aprovado e issue #101 corrigida no PR #106 |
| Tag da versão `v1.1.0` | **Pendente** | Só existem as tags `v0.1.0` e `v1.0.0`. Criar a tag anotada `v1.1.0` no commit `2681215` da `main` e a Release com a seção `[1.1.0]` do CHANGELOG ([processo-release.md](../processo-release.md), passo 6) |
| Números da suíte de regressão | Atualizados | Na v1.1.0: 370 métodos de teste no back-end (409 execuções) e 3 testes de sistema (CT-SIS-01 a CT-SIS-03). A seção 6 descreve a v1.0.0 (325 métodos e 2 testes de sistema). |

## Anexo A. Comandos para reproduzir

```bash
git fetch --all --tags
git rev-list --count origin/main..origin/release/v1.0.0
git log --oneline origin/develop..origin/release/v1.0.0
git diff --stat origin/develop origin/main
git ls-remote --tags origin
git cat-file -t v0.1.0
git log origin/release/v1.0.0 --no-merges --format='%s' \
  | grep -Ev '^(feat|fix|docs|chore|test|ci|refactor|style|perf|build|revert)(\(.*\))?!?:'
git log --format='%h %ad %s' --date=short -- backend/src/main/resources/db/migration/
gh api repos/connect-crm-lr/connect-crm/rules/branches/release/v1.0.0
gh api "repos/connect-crm-lr/connect-crm/pulls?state=all&per_page=100" --paginate
gh run view 43657603788 -R connect-crm-lr/connect-crm --log-failed
cd backend && ./mvnw test
```

## Referências

- [plano-de-testes.md](../plano-de-testes.md), [relatorio-execucao-testes.md](../relatorio-execucao-testes.md), [teste-aceitacao.md](../teste-aceitacao.md) e [avaliacao-heuristica.md](../avaliacao-heuristica.md).
- `.github/workflows/ci.yml` e [e2e/README.md](../../e2e/README.md).
- [PR #73 — API do painel inicial](https://github.com/connect-crm-lr/connect-crm/pull/73).
- IEEE 828 — Configuration Management in Systems and Software Engineering.
- ISO/IEC/IEEE 14764 — Software Engineering — Software Life Cycle Processes — Maintenance.
