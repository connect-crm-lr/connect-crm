# MCS 01 — Solicitações de mudança (Change Requests)

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Manutenção e Configuração de Software (MCS)  
**Responsável:** Yan Santos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Data de consulta ao repositório:** 05/12/2026

## 1. Resumo

Este documento registra 7 solicitações de mudança (CR) reais do Connect CRM, feitas depois que o MVP já estava funcionando. Cada CR tem a origem, a classificação pela ISO/IEC 14764, a decisão tomada e a evidência no GitHub. As 4 categorias da norma aparecem: 2 corretivas, 2 perfectivas, 1 adaptativa e 1 preventiva, mais 1 CR adiada para a próxima versão.

## 2. Como uma mudança é registrada no projeto

No Connect CRM, a solicitação de mudança é uma **issue do GitHub**. O processo está no [CONTRIBUTING.md](../../CONTRIBUTING.md):

1. A issue descreve o problema ou a melhoria, como reproduzir, o esperado e os critérios de aceitação.
2. A issue recebe a label de prioridade e a label do tipo de manutenção (ISO/IEC 14764), e entra numa milestone.
3. A mudança é feita numa branch própria e entra por PR, com o template preenchido e `Closes #número`.
4. O PR só é mergeado com o CI verde e 1 aprovação de outro integrante.

A análise de impacto e a aprovação de cada CR estão no [02-impacto-e-ccb.md](02-impacto-e-ccb.md).

## 3. Classificação usada (ISO/IEC 14764)

| Tipo | Grupo | Quando se aplica | Label no GitHub |
|---|---|---|---|
| Corretiva | Correção | Corrige um defeito encontrado depois da entrega | `manutenção: corretiva` |
| Preventiva | Correção | Corrige uma falha latente antes que ela vire falha em uso | `manutenção: preventiva` |
| Adaptativa | Melhoria | Mantém o software utilizável num ambiente que mudou | `manutenção: adaptativa` |
| Perfectiva | Melhoria | Melhora ou acrescenta funcionalidade, desempenho ou manutenibilidade | `manutenção: perfectiva` |

## 4. Solicitações de mudança

| CR | Solicitação | Origem | Tipo (ISO/IEC 14764) | Prioridade | Decisão | Evidência |
|---|---|---|---|---|---|---|
| CR-01 | A ficha do cliente não atualizava depois de editar o cliente; uma segunda edição podia desfazer a primeira | Execução do plano de testes (caso CT-RF003-05), 01/12 | Corretiva | Média | Aprovada e implementada | [Issue #101](https://github.com/connect-crm-lr/connect-crm/issues/101) → [PR #106](https://github.com/connect-crm-lr/connect-crm/pull/106) |
| CR-02 | Os rótulos dos formulários não estavam ligados aos campos; leitores de tela não anunciavam o nome do campo | Teste de sistema com Playwright (PR #116), que não achava os campos pelo rótulo, 03/12 | Corretiva | Média | Aprovada e implementada | [Issue #115](https://github.com/connect-crm-lr/connect-crm/issues/115) → [PR #120](https://github.com/connect-crm-lr/connect-crm/pull/120) |
| CR-03 | Separar a cor e o código da cor no estoque (antes eram um campo só, `cor_codigo`) | Apresentação e QA da v1.0 (item ALT-02), 30/11 | Perfectiva | Sem label de prioridade nos PRs | Aprovada e implementada em 2 PRs, mergeados juntos | [PR #91](https://github.com/connect-crm-lr/connect-crm/pull/91) (back-end e migration V3) e [PR #92](https://github.com/connect-crm-lr/connect-crm/pull/92) (telas) |
| CR-04 | Corrigir 3 problemas de gravidade 3 da avaliação heurística: cor livre no estoque (E1), landing sem botão visível (L1) e recuperação de senha prometendo e-mail (R1) | Avaliação heurística de Nielsen (issue #34), 03/12 | Perfectiva | Alta | Aprovada e implementada | [Issue #121](https://github.com/connect-crm-lr/connect-crm/issues/121) → [PR #122](https://github.com/connect-crm-lr/connect-crm/pull/122) |
| CR-05 | Subir banco, API e front juntos com um único comando, com ordem de inicialização e verificação de saúde | Critério de orquestração e provisionamento de Sistemas Distribuídos, 01/12 | Adaptativa | Média na issue; alta no PR | Aprovada e implementada | [Issue #95](https://github.com/connect-crm-lr/connect-crm/issues/95) → [PR #114](https://github.com/connect-crm-lr/connect-crm/pull/114) |
| CR-06 | Separar o usuário dono do banco do usuário da aplicação, que só lê e grava dados | Critério de segurança de Banco de Dados, 01/12 | Preventiva | Alta | Aprovada e implementada | [Issue #96](https://github.com/connect-crm-lr/connect-crm/issues/96) → [PR #103](https://github.com/connect-crm-lr/connect-crm/pull/103) |
| CR-07 | Permitir enviar a foto do tecido pelo aparelho, em vez de só por URL (problema K1, gravidade 3) | Avaliação heurística de Nielsen (issue #34), 03/12 | Perfectiva | Gravidade 3 na avaliação | **Adiada** para a v1.1.0: exige upload e armazenamento de arquivos no back-end, fora do escopo do code freeze | [PR #122](https://github.com/connect-crm-lr/connect-crm/pull/122) (descrição); [avaliação heurística](../avaliacao-heuristica.md), seção 3 |

## 5. Detalhe de cada CR

### CR-01 — Ficha do cliente desatualizada depois da edição

- **Problema:** com a ficha aberta, editar o cliente atualizava o card da lista, mas a ficha continuava com os dados antigos. Um novo "Editar" pela ficha abria o formulário com os valores antigos, e salvar desfazia a edição anterior.
- **Por que é corretiva:** é um defeito encontrado depois da entrega do MVP, na execução dos testes manuais ([relatório de execução](../relatorio-execucao-testes.md)).
- **Solução:** a ficha passa a ser montada de novo depois de salvar, com os dados atualizados (`frontend/src/pages/Clientes.jsx`).

### CR-02 — Rótulos dos formulários sem ligação com os campos

- **Problema:** em 6 formulários, o `<label>` ficava ao lado do campo, sem `htmlFor` nem `id`.
- **Por que é corretiva:** é um defeito de acessibilidade, achado por um teste automatizado: o nome do campo aparecia na tela, mas não ficava associado a ele.
- **Solução:** `htmlFor` e `id` gerados com `useId` do React, e mensagens de erro ligadas por `aria-describedby`, sem mudança visual.

### CR-03 — Cor e código da cor separados no estoque

- **Problema:** o estoque guardava cor e código num campo só (`cor_codigo`), o que dificultava buscar e mostrar a cor.
- **Por que é perfectiva:** o sistema funcionava; a mudança melhora a estrutura dos dados e a leitura nas telas.
- **Solução:** a migration `V3__separar_cor_codigo_estoque.sql` divide o campo em `codigo` (opcional) e `cor` (obrigatória), com a cor normalizada. As telas passam a mostrar as duas colunas.

### CR-04 — Problemas de gravidade 3 da avaliação heurística

- **Problema:** a cor livre no "Registrar entrada" podia dividir o saldo por erro de digitação (E1); a landing só mostrava o botão de entrada depois de uma rolagem longa (L1); a recuperação de senha prometia um e-mail que não era enviado (R1).
- **Por que é perfectiva:** são melhorias de usabilidade sobre funções que já funcionavam.
- **Solução:** sugestão das cores já cadastradas com confirmação antes de criar uma cor nova; título e botão da landing no primeiro quadro; aviso fixo de que esta versão não envia e-mail.

### CR-05 — Orquestração com Docker Compose

- **Problema:** para rodar o sistema era preciso subir banco, API e front separadamente.
- **Por que é adaptativa:** adapta o sistema a um novo ambiente de execução (containers orquestrados), sem mudar as regras de negócio.
- **Solução:** `docker-compose.yml` na raiz com os serviços `db`, `api` e `web`, healthchecks e ordem de subida ([docker-compose.md](../docker-compose.md)).

### CR-06 — Usuário do banco com privilégio mínimo

- **Problema:** a aplicação usava o mesmo usuário que cria as tabelas. Um defeito ou ataque podia apagar ou alterar a estrutura do banco.
- **Por que é preventiva:** corrige uma falha latente de segurança antes de ela causar dano.
- **Solução:** usuário `connectcrm_app` só com `SELECT`, `INSERT`, `UPDATE` e `DELETE`; o Flyway continua com o usuário dono. Um teste de integração prova que o usuário da aplicação não consegue `DROP TABLE` nem `CREATE TABLE`.

### CR-07 — Envio da foto do tecido pelo aparelho (adiada)

- **Problema:** no Catálogo, a foto do tecido só pode ser informada por URL.
- **Decisão:** adiada para a v1.1.0. A mudança exige receber e guardar arquivos no back-end, o que é funcionalidade nova depois do code freeze de 23/11 ([processo-release.md](../processo-release.md)).

## 6. Resumo por tipo

| Tipo | CRs | Situação |
|---|---|---|
| Corretiva | CR-01, CR-02 | Implementadas |
| Perfectiva | CR-03, CR-04, CR-07 | CR-03 e CR-04 implementadas; CR-07 adiada |
| Adaptativa | CR-05 | Implementada |
| Preventiva | CR-06 | Implementada |

## 7. Referências

- [CONTRIBUTING.md](../../CONTRIBUTING.md), seções 3 e 4.
- [relatorio-execucao-testes.md](../relatorio-execucao-testes.md) e [avaliacao-heuristica.md](../avaliacao-heuristica.md).
- Issues [#95](https://github.com/connect-crm-lr/connect-crm/issues/95), [#96](https://github.com/connect-crm-lr/connect-crm/issues/96), [#101](https://github.com/connect-crm-lr/connect-crm/issues/101), [#115](https://github.com/connect-crm-lr/connect-crm/issues/115) e [#121](https://github.com/connect-crm-lr/connect-crm/issues/121).
- ISO/IEC/IEEE 14764 — Software Engineering — Software Life Cycle Processes — Maintenance.
