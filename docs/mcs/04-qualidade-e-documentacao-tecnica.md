# MCS 04 — Qualidade de código e documentação técnica

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Manutenção e Configuração de Software (MCS)  
**Responsável:** João Pedro Carvalho Abdala  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Data de consulta ao repositório:** 05/12/2026

## 1. Resumo

O código está modularizado em camadas, sem atalhos entre elas, e segue um guia de comentários próprio. A qualidade é verificada automaticamente por 4 checks do CI, obrigatórios em todo PR que mexe no código. As lacunas estão na análise estática do back-end, nos testes de componente do front-end e em telas grandes demais.

## 2. Arquitetura em camadas

O back-end segue Controller → Service → Repository. Nenhum controller acessa um repository direto: todos passam pelo service (a busca por `Repository` em `controller/` não retorna nada). A arquitetura completa, com diagramas, está em [arquitetura-e-infraestrutura.md](../arquitetura-e-infraestrutura.md), seção 2.2.

| Camada (pacote) | Responsabilidade | Arquivos | Linhas |
|---|---|---|---|
| `controller/` | Recebe a requisição HTTP e chama o service | 10 | 493 |
| `service/` | Regras de negócio e transações | 12 | 1.203 |
| `repository/` | Consultas ao banco (Spring Data JPA) | 10 | 340 |
| `model/` | Entidades e enums | 15 | 1.129 |
| `dto/` | JSON de entrada e de saída | 27 | 718 |
| `exception/` | Erros do sistema e resposta de erro padrão | 5 | 154 |
| `config/` | Segurança, CORS e rastreio de requisições | 4 | 198 |

O front-end separa telas (`pages/`), componentes reaproveitados (`components/`), chamadas à API (`services/`), rotas (`routes/`), sessão (`contexts/` e `hooks/`) e formatadores (`utils/`). Só o `services/api.js` chama a API diretamente; os outros arquivos de `services/` passam por ele.

## 3. Padrões de projeto

O [AGENTS.md](../../AGENTS.md), seção 8.1, define que o projeto usa só os padrões que aparecem naturalmente no código, e que cada ocorrência recebe um comentário identificando o padrão.

| Padrão | Onde aparece | Comentários no back-end |
|---|---|---|
| Singleton | Beans do Spring (`@Service`, `@Repository`, `@RestController`) | 16 |
| Iterator | Percorrer coleções com for-each ou `stream()` | 14 |
| Factory Method | Métodos estáticos de conversão, ex.: `TagResponse.de(tag)` | 13 |
| Decorator | `@Transactional`: o Spring envolve o service num proxy que abre e fecha a transação | 7 |

## 4. Guia de comentários

O [CONTRIBUTING.md](../../CONTRIBUTING.md), seção 8, define que o comentário explica o **porquê**: a regra de negócio ou a decisão técnica que o código sozinho não mostra.

| Fica | Sai |
|---|---|
| Regra de negócio, citando RF, RD ou o AGENTS | Comentário que só repete o código |
| Decisão técnica não óbvia (trava no estoque, transação, Hikari, CORS, JWT) | Código comentado (o histórico fica no Git) |
| Marcadores de padrão de projeto | Histórico e datas ("antes era assim", número de issue) |
| Aviso de segurança ou comportamento inesperado | `TODO` ou `FIXME` já resolvido |

Os comentários de todo o código foram revisados por esse guia no [PR #123](https://github.com/connect-crm-lr/connect-crm/pull/123). Na `release/v1.0.0` não há nenhum `TODO` ou `FIXME` no back-end nem no front-end.

## 5. Verificações automáticas

| Verificação | O que confere | Quando roda | Obrigatória para o merge |
|---|---|---|---|
| `Back-end (build e testes)` | Compila e roda os 325 testes do back-end com PostgreSQL 17 | PR ou push que mexe em `backend/`, `database/` ou no CI | Sim |
| `Back-end (imagem Docker)` | Constrói a imagem Docker da API | Mesmos caminhos do job anterior | Sim |
| `Front-end (lint e build)` | ESLint (regras recomendadas, React Hooks e React Refresh) e build do Vite | PR ou push que mexe em `frontend/` ou no CI | Sim |
| `Sistema (E2E)` | Sobe banco, API e front e roda o Playwright | PR ou push que mexe em `backend/`, `frontend/`, `database/`, `e2e/`, `docker-compose.yml` ou no CI | Sim |
| Revisão de código | Checklist do revisor ([CONTRIBUTING.md](../../CONTRIBUTING.md), seção 5) | PR | Sim, 1 aprovação |

Um filtro de caminhos (`dorny/paths-filter`) decide quais jobs rodam: um PR só de documentação não dispara nenhum. Os 4 checks viraram obrigatórios no ruleset em 04/12/2026 (detalhes no [03](03-itens-de-configuracao-e-versionamento.md), seção 7). Não há lint ou formatador no back-end (Checkstyle, Spotless, PMD) nem medição de cobertura (JaCoCo).

## 6. Documentação técnica

A tabela usa os 6 tipos de documentação técnica vistos na disciplina.

| Tipo | Onde está | Situação |
|---|---|---|
| Instalação | [README.md](../../README.md) (*Como rodar localmente*), [docker-compose.md](../docker-compose.md), `backend/README.md`, `database/README.md` | Completo |
| Configuração | `.env.example`, `database/.env.example`, `frontend/.env.example`, `application.yaml` comentado, [deploy.md](../deploy.md) | Completo |
| Arquitetura | [arquitetura-e-infraestrutura.md](../arquitetura-e-infraestrutura.md) (PR #111), [revisão da modelagem do banco](../connect-crm-revisao-modelagem-banco.md) | Completo |
| API | [arquitetura-e-infraestrutura.md](../arquitetura-e-infraestrutura.md), seção 2.4: rotas por recurso, acesso e formato de erro | Parcial: sem OpenAPI/Swagger nem exemplos de requisição |
| Usuário | [manual-do-usuario.md](../manual-do-usuario.md) (PR #113) | Completo |
| Manutenção | [CONTRIBUTING.md](../../CONTRIBUTING.md), [processo-release.md](../processo-release.md), [AGENTS.md](../../AGENTS.md) | Completo para o fluxo do código; o Plano de Manutenção fica com outra parte do trabalho |

Dois documentos ainda não acompanham o código:

- `frontend/README.md` continua com o texto padrão do template do Vite.
- O [AGENTS.md](../../AGENTS.md), seção 7.1, cita a pasta `frontend/src/mocks/`, que não existe mais.

## 7. Pontos de melhoria

| Problema | Por que importa | Como corrigir |
|---|---|---|
| Back-end sem análise estática e cobertura | Problemas de estilo e trechos sem teste passam sem aviso | JaCoCo e Checkstyle (ou Spotless) no `pom.xml` e no CI |
| Front-end sem testes de componente | O E2E cobre o fluxo principal, mas uma mudança de tela pode quebrar outra fora dele | Testes de componente com Vitest |
| Telas grandes: `Clientes.jsx` com 560 linhas e `NovoPedido.jsx` com 411 | Fica difícil entender e alterar a tela | Mover os modais para `components/` |
| API sem OpenAPI | Quem integra precisa ler o código para ver os campos | springdoc-openapi |
| `frontend/README.md` e `AGENTS.md`, seção 7.1, desatualizados | Informação errada para quem chega | Atualizar os dois |

## 8. Referências

- [AGENTS.md](../../AGENTS.md), seções 3, 7 e 8; [CONTRIBUTING.md](../../CONTRIBUTING.md), seções 5 e 8.
- [arquitetura-e-infraestrutura.md](../arquitetura-e-infraestrutura.md).
- [PR #111 — documento de arquitetura](https://github.com/connect-crm-lr/connect-crm/pull/111), [PR #113 — manual do usuário](https://github.com/connect-crm-lr/connect-crm/pull/113), [PR #123 — limpeza dos comentários](https://github.com/connect-crm-lr/connect-crm/pull/123).
- `.github/workflows/ci.yml`.
- PRESSMAN, R. S.; MAXIM, B. R. *Engenharia de Software: uma abordagem profissional*. 9. ed. Porto Alegre: AMGH, 2021.
