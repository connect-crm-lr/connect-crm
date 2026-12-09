# Relatório de execução dos testes — Connect CRM v1.0

Execução dos 101 casos do `docs/plano-de-testes.md` (issue #52).

- **Ambiente:** back-end Spring Boot (porta 8080) com PostgreSQL 17 no Docker; front-end Vite (porta 5173); Chrome; perfil `dev` com os dados de demonstração.
- **Versão:** `develop` ff910df (inclui o PR #93) (botão Registrar interação na ficha); o CT-RNF001-01 e a correção da issue #101 foram conferidos na v1.1.0 (main 2681215).
- **Data de execução:** automatizados no CI a cada PR (último run verde na develop ff910df); manuais executados em 30/11/2026; avaliação heurística (CT-RNF001-01) em 03/12/2026; aceitação em 22/11/2026; backup e restauração (CT-RNF004) em 27/10/2026, na revisão do PR #28.
- **Executado por:** Gabriel Carvalho (casos manuais); GitHub Actions (automatizados); equipe com o revendedor (aceitação); autor e revisor do PR #28 (backup).
- **Meta (TAP):** pelo menos 90% dos casos executados aprovados.

## Resumo

| Tipo | Casos | Executados | Aprovados | Não executados |
|---|---|---|---|---|
| U — Unidade | 50 | 50 | 50 | 0 |
| C — Controller | 7 | 7 | 7 | 0 |
| I — Integração | 20 | 20 | 20 | 0 |
| M — Manual de tela | 23 | 23 | 23 | 0 |
| A — Aceitação | 1 | 1 | 1 | 0 |
| **Total** | **101** | **101** | **101 (100%)** | **0** |

**Meta atingida:** os 101 casos foram executados e aprovados. O CT-RNF001-01 (avaliação heurística de Nielsen, issue #34), que estava pendente na primeira versão deste relatório, foi executado em 03/12/2026.

## Automatizados (U, C e I)

Os 77 casos rodam com `./mvnw test` no GitHub Actions: são 301 métodos de teste e 327 execuções, todas aprovadas. A tabela mostra onde cada grupo de casos é verificado.

| Casos | Onde |
|---|---|
| 57 casos | Citados pelo ID no `@DisplayName` dos testes (ex.: `CT-RF017-01`, `CT-RD003a009-01`) |
| CT-RF001-01, 02, 03, 06 | `SegurancaIntegracaoTest` (pelo nome do método, conforme o plano) |
| CT-RF005-01 a 05, CT-RD015-01 e 02 | `TagServiceTest` e `TagControllerTest` |
| CT-RNF003-02, CT-RNF006-01 a 05 | `AuthServiceTest` e `GlobalExceptionHandlerTest` |
| CT-RF006-02 e 03 | `PedidoIntegrationTest.marcarComoPago_...` e `ClienteIntegrationTest.desativar_soConsideraNegociacoesEmAndamentoEPedidosEmAberto` |
| CT-RF021-04 | `EstoqueIntegrationTest.listar_mostraALinhaComEstoqueBaixo` |
| CT-RF022-01 e 02 | `ListagensIntegrationTest.listarPedidos_filtraPorPeriodo` e `total_somaSemCanceladosNoPeriodoIsolado` |
| CT-RNF003-01 | Migration V2 grava a senha com hash `$2a$10$` (BCrypt), e o login do usuário da V2 passa no `SegurancaIntegracaoTest` |

## Manuais (M)

| ID | Resultado | Evidência |
|---|---|---|
| CT-RF001-04 | Aprovado | Login abre `/dashboard` |
| CT-RF001-05 | Aprovado | `/clientes` sem sessão redireciona para `/login` |
| CT-RF002-01 | Aprovado | E-mail cadastrado: "Se o e-mail estiver cadastrado, enviaremos o link" |
| CT-RF002-02 | Aprovado | E-mail não cadastrado: a mesma mensagem |
| CT-RF003-06 | Aprovado | Busca com 1 resultado: "1 cliente"; lista completa: "8 clientes" |
| CT-RF004-02 | Aprovado | Filtro Camisaria: "2 clientes"; Todos: volta a "8 clientes" |
| CT-RF005-06 | Aprovado | "A tag "Teste QA" está em 1 cliente. Excluir remove a tag desses clientes. Deseja excluir?" e a tag some |
| CT-RF024-02 | Aprovado | "Mostrar inativos": 10 clientes, inativos com selo e botão Reativar |
| CT-RF006-01 | Aprovado | Aba Dados com e-mail, CPF/CNPJ, cidade/UF e tags |
| CT-RF019-01 | Aprovado | `wa.me/5511982345678?text=Olá Ateliê Bella Noiva, como podemos ajudar hoje?` |
| CT-RF019-02 | Aprovado | Com a tag Moda Infantil: "...acabou de chegar um novo mostruário de Moda Infantil, posso agendar uma visita?" |
| CT-RF019-03 | Aprovado | "Ateliê Bella Noiva & Filhos" virou `Ateli%C3%AA ... %26%20Filhos` na URL (nome revertido depois) |
| CT-RF014-01 | Aprovado | Cards com nome, composição, gramatura, largura e `R$ 26,90/m` |
| CT-RF023-02 | Aprovado | Pede confirmação; o tecido sai da lista e aparece em "Mostrar inativos" (reativado depois) |
| CT-RF010-02 | Aprovado | O modal Registrar entrada abre com a data de hoje |
| CT-RF008-04 | Aprovado | 1,5 m → R$ 32,85 e 2 m → R$ 43,80 ao vivo; "Pedido #P-0016 criado: R$ 43,80 — Em aberto." (cancelado depois, estoque devolvido) |
| CT-RF007-02 | Aprovado | Card movido de coluna continua no lugar depois de recarregar |
| CT-RF007-03 | Aprovado | Em Fechada aparece "Criar pedido para este cliente?", e "Criar pedido" abre o Novo Pedido com o cliente preenchido |
| CT-RF022-03 | Aprovado | `#P-0016`, `30/11/2026`, `R$ 43,80` |
| CT-RNF004-01 a 03 | Aprovado | Executados na validação do PR #28: backup com data e hora, restauração com contagens iguais e bloqueio com conexão aberta |
| CT-RNF001-01 | Aprovado | Avaliação heurística em 03/12/2026 (issue #34, [avaliacao-heuristica.md](avaliacao-heuristica.md)): 32 problemas com gravidade, nenhum catastrófico. Os 4 de gravidade 3 foram corrigidos: E1, L1 e R1 no PR #122 e K1 na issue #136, corrigido nos PRs #137 e #142 (v1.1.0) |

## Aceitação (A)

| ID | Resultado | Evidência |
|---|---|---|
| CT-RNF001-02 | Aprovado | Teste com o revendedor: SUS 90 (meta > 80); 4 de 5 tarefas sem ajuda |

## Achado durante a execução (issue #101)

- **Ficha não atualiza depois de editar o cliente.** Com a ficha aberta, editar o cliente atualiza o card da lista, mas a ficha continua com os dados antigos até ser reaberta. Se o usuário clicar em Editar de novo pela ficha, o formulário vem com os dados antigos e pode sobrescrever a edição. Gravidade: média. Label: `manutenção: corretiva`. Registrado na issue #101.
- **Situação:** corrigido no PR #106 (02/12/2026); a ficha passa a mostrar os dados novos logo depois de editar.
