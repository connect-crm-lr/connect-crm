# Documentação de MCS

Documentos da disciplina de Manutenção e Configuração de Software do Connect CRM. Um arquivo por requisito, com estes nomes:

| Arquivo | Conteúdo | Responsável |
|---|---|---|
| `01-change-requests.md` | No mínimo 5 solicitações de mudança, com a classificação da ISO/IEC 14764, a decisão e a evidência | Yan |
| `02-impacto-e-ccb.md` | Composição do CCB, fluxo de aprovação e avaliação de impacto de cada CR | Yan |
| `03-itens-de-configuracao-e-versionamento.md` | Itens de configuração, Git Flow, Conventional Commits, SemVer, tags, releases e proteção das branches | João |
| `04-qualidade-e-documentacao-tecnica.md` | Arquitetura em camadas, padrões de projeto, guia de comentários, verificações automáticas e documentação técnica | João |
| `05-auditoria-e-testes-de-regressao.md` | Auditoria de configuração, checks do CI, testes automatizados, E2E e um exemplo real de regressão pega pelo CI | João |

## Regras

- Português, frases curtas, tabelas e listas quando ajudarem.
- Toda afirmação com evidência: link de PR, issue, commit ou arquivo do repositório.
- Imagens em [`../img/mcs/`](../img/mcs/), citadas assim: `![Descrição](../img/mcs/nome.png)`.
- Se o assunto já está em outro documento do repositório, resumir e colocar o link.
- Nenhum segredo (senha, e-mail de login, `database/.env`).

## Fontes no repositório

- [`CONTRIBUTING.md`](../../CONTRIBUTING.md) (branches, commits, labels, PRs e comentários)
- [`AGENTS.md`](../../AGENTS.md) (arquitetura e padrões de projeto)
- [`CHANGELOG.md`](../../CHANGELOG.md) e [`docs/processo-release.md`](../processo-release.md)
- [`docs/plano-de-testes.md`](../plano-de-testes.md), [`docs/relatorio-execucao-testes.md`](../relatorio-execucao-testes.md) e [`docs/teste-aceitacao.md`](../teste-aceitacao.md)
- [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
