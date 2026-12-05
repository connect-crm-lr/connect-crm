# MCS 02 — Análise de impacto e CCB

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Manutenção e Configuração de Software (MCS)  
**Responsável:** Yan Santos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Data de consulta ao repositório:** 05/12/2026

## 1. Resumo

O Connect CRM não tem um comitê de mudanças com reuniões formais. O papel do CCB (Change Control Board) é exercido pela própria equipe de 4 integrantes, por meio das issues e dos PRs do GitHub: toda mudança precisa de 1 aprovação de outro integrante e dos 4 checks do CI antes de entrar. Este documento descreve essa composição, o fluxo de aprovação e a análise de impacto das 7 solicitações de mudança do [01-change-requests.md](01-change-requests.md).

## 2. Composição do CCB

Os papéis vêm do [roadmap](../connect-crm-roadmap.md), seção 2, e do TAP do projeto.

| Integrante | Papel no projeto | Papel no CCB |
|---|---|---|
| Maria Eduarda Martins Passos | Gerente do projeto e Product Owner | Representa o cliente e decide prioridade e escopo |
| Gabriel Carvalho de Oliveira | Back-end, revisor dos PRs e administrador do repositório | Avalia o impacto técnico, revisa e configura as regras do repositório |
| João Pedro Carvalho Abdala | Banco de dados e back-end | Avalia o impacto no banco (migrations, consultas, transações) e revisa PRs |
| Yan Santos | Front-end e contato com o cliente | Avalia o impacto nas telas, revisa PRs e leva as mudanças ao cliente |

O cliente (o revendedor da LR Representações) não vota no CCB, mas é a origem de parte das solicitações, como as do teste de aceitação ([teste-aceitacao.md](../teste-aceitacao.md)).

## 3. Fluxo de aprovação

| Etapa | O que acontece | Onde fica registrado |
|---|---|---|
| 1. Registro | A mudança vira uma issue, com problema, como reproduzir, esperado e critérios de aceitação | Issue |
| 2. Classificação | Recebe a label de tipo de manutenção (ISO/IEC 14764), a label de prioridade e a milestone | Labels e milestone da issue |
| 3. Análise de impacto | Quem vai implementar lista os arquivos, as camadas e os testes afetados. Decisão de escopo ou de modelagem é confirmada com a equipe antes de implementar ([AGENTS.md](../../AGENTS.md), seção 2) | Corpo da issue e do PR |
| 4. Implementação | Branch própria a partir da `develop` (ou da `release/` durante uma release) | Commits no padrão Conventional Commits |
| 5. Verificação | O CI roda os checks; o autor descreve "Como testar" no PR | Aba *Checks* do PR |
| 6. Aprovação | 1 aprovação de outro integrante; o autor não aprova o próprio PR | Aba *Reviews* do PR |
| 7. Integração | Merge commit na `develop` e registro no `CHANGELOG.md` | Histórico do Git e CHANGELOG |

As etapas 5 e 6 são obrigatórias por regra do GitHub: o ruleset `protecao-main-develop` exige os 4 checks do CI e 1 aprovação nas branches `main`, `develop` e `release/v1.0.0` (detalhes no [03-itens-de-configuracao-e-versionamento.md](03-itens-de-configuracao-e-versionamento.md), seção 7).

Depois do code freeze de 23/11, a regra mudou: funcionalidade nova fica para a versão seguinte, e só correções entram na release ([processo-release.md](../processo-release.md)). Foi esse critério que adiou a CR-07.

## 4. Análise de impacto de cada CR

| CR | Tipo | Arquivos e camadas afetados | Tamanho do PR | Banco | Testes | Risco | Aprovado por |
|---|---|---|---|---|---|---|---|
| CR-01 (#101 → #106) | Corretiva | Front-end: 1 tela (`Clientes.jsx`) | +5 −4, 1 arquivo | Sem mudança | Roteiro manual no PR | Baixo: só a remontagem da ficha | Yan |
| CR-02 (#115 → #120) | Corretiva | Front-end: 6 formulários (Clientes, Catálogo, Estoque, Novo Pedido, Interações, Follow-ups) | +132 −58, 6 arquivos | Sem mudança | Coberto pelo teste de sistema (Playwright), que acha os campos pelo rótulo | Baixo: nada muda no visual | João |
| CR-03 (#91 e #92) | Perfectiva | Back-end (DTOs, entidade, repository, service), migration e front-end (Estoque, Novo Pedido, Histórico, Dashboard) | +415 −83 em 22 arquivos, mais +47 −24 em 6 | Migration nova `V3`: `cor_codigo` vira `codigo` e `cor` | 13 classes de teste ajustadas; `./mvnw test` com 327 de 327 | Alto: muda o banco e a API ao mesmo tempo. Os 2 PRs foram mergeados juntos, sem deploy entre eles | Yan |
| CR-04 (#121 → #122) | Perfectiva | Front-end (Estoque, landing, Recuperar senha) e documentação (AGENTS, manual, plano de testes) | +101 −91, 7 arquivos | Sem mudança | Casos da recuperação de senha atualizados no plano de testes | Médio: muda o fluxo do registro de entrada | João |
| CR-05 (#95 → #114) | Adaptativa | Infraestrutura: `docker-compose.yml`, `frontend/Dockerfile`, `nginx.conf`, `.env.example` e documentação | +282 −0, 6 arquivos | Banco no container, sem porta publicada | Healthcheck do banco e da API; depois virou a base do job `Sistema (E2E)` | Baixo: não muda o código da aplicação | João |
| CR-06 (#96 → #103) | Preventiva | Configuração (`application.yaml`), script de banco e documentação | +375 −3, 5 arquivos | Novo usuário `connectcrm_app`, só com leitura e gravação de dados | `UsuarioAppPrivilegioIntegrationTest`: `DROP TABLE` e `CREATE TABLE` recusados | Médio: exige criar o usuário em produção (Neon) antes do deploy | João |
| CR-07 (K1) | Perfectiva | Back-end (upload e armazenamento de arquivo) e front-end (Catálogo) | Não implementada | Provável coluna ou tabela nova para a imagem | A definir | Alto para a release: funcionalidade nova depois do code freeze | Adiada na descrição do PR #122, aprovado por João |

Os tamanhos e os arquivos vêm da aba *Files changed* de cada PR, e os aprovadores, da aba *Reviews*.

## 5. Observações

- **Impacto no banco é o maior risco.** Só a CR-03 criou uma migration. Ela foi dividida em 2 PRs (back-end e front-end), revisados separadamente e mergeados juntos, para o sistema publicado nunca ficar com o banco novo e as telas antigas.
- **Um dos 4 integrantes sempre aprovou o PR de outro.** Nas 6 CRs implementadas, o autor foi o Gabriel e a aprovação veio do Yan ou do João.
- **A análise de impacto fica no PR, não num formulário separado.** O template do PR pede descrição, tipo de manutenção e "Como testar". Uma melhoria possível é acrescentar ao template um campo "Impacto" (camadas, banco e risco), para o registro ficar padronizado.

## 6. Referências

- [01-change-requests.md](01-change-requests.md) e [03-itens-de-configuracao-e-versionamento.md](03-itens-de-configuracao-e-versionamento.md).
- [CONTRIBUTING.md](../../CONTRIBUTING.md), [AGENTS.md](../../AGENTS.md), seção 2, e [processo-release.md](../processo-release.md).
- [connect-crm-roadmap.md](../connect-crm-roadmap.md), seção 2.
- PRs [#91](https://github.com/connect-crm-lr/connect-crm/pull/91), [#92](https://github.com/connect-crm-lr/connect-crm/pull/92), [#103](https://github.com/connect-crm-lr/connect-crm/pull/103), [#106](https://github.com/connect-crm-lr/connect-crm/pull/106), [#114](https://github.com/connect-crm-lr/connect-crm/pull/114), [#120](https://github.com/connect-crm-lr/connect-crm/pull/120) e [#122](https://github.com/connect-crm-lr/connect-crm/pull/122).
- IEEE 828 — Configuration Management in Systems and Software Engineering.
