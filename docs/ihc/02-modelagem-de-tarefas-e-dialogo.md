# IHC 02 — Modelagem de tarefas e diálogo

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Interface Humano-Computador (IHC)  
**Responsável:** Yan Santos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Data de consulta ao repositório:** 05/12/2026

## 1. Resumo

Este documento modela 3 tarefas centrais do revendedor com HTA (Análise Hierárquica de Tarefas), mostra o mapa de navegação entre as telas e lista os diálogos de confirmação e de erro do sistema. Os passos seguem o [manual do usuário](../manual-do-usuario.md) e o código das telas em `frontend/src/`.

## 2. Análise hierárquica de tarefas (HTA)

Na HTA, cada tarefa é dividida em subtarefas numeradas, e um **plano** diz em que ordem e em que condição elas são feitas.

### Tarefa 1 — Atender um cliente e agendar o retorno

```text
1. Atender um cliente e agendar o retorno
   1.1 Abrir Clientes
   1.2 Encontrar o cliente
       1.2.1 Buscar pelo nome
       1.2.2 ou filtrar por uma tag
   1.3 Chamar no WhatsApp (botão WhatsApp; a mensagem já vem pronta)
   1.4 Abrir a ficha do cliente
   1.5 Registrar a interação
       1.5.1 Clicar em "Registrar interação"
       1.5.2 Escolher o tipo (WhatsApp, Ligação, Visita ou Outro)
       1.5.3 Conferir a data (vem com hoje; não pode ser no futuro)
       1.5.4 Escrever o que foi conversado
       1.5.5 Clicar em "Registrar"
   1.6 Agendar o retorno
       1.6.1 Abrir a aba Follow-ups e clicar em "+ Novo Follow-up"
       1.6.2 Escolher a data prevista e escrever a descrição
       1.6.3 Clicar em "Salvar"

Plano 1: fazer 1.1 → 1.2 → 1.3 → 1.4 → 1.5. Fazer 1.6 só se houver um próximo contato combinado.
Plano 1.2: usar 1.2.1 quando souber o nome; usar 1.2.2 para chamar vários clientes de um mesmo interesse.
```

Evidência: [manual](../manual-do-usuario.md), seções 4.1, 4.3, 5.1 e 5.2.

### Tarefa 2 — Registrar a chegada de tecido

```text
2. Registrar a chegada de tecido
   2.1 Abrir Estoque
   2.2 Clicar em "Registrar entrada"
   2.3 Escolher o tecido
   2.4 Informar a cor
       2.4.1 Escolher uma cor sugerida (o código vem preenchido)
       2.4.2 ou digitar uma cor nova e confirmar "Criar cor nova?"
   2.5 Informar o código da cor, se houver
   2.6 Informar a metragem e conferir a data (vem com hoje)
   2.7 Clicar em "Registrar" e conferir o saldo atual

Plano 2: fazer 2.1 a 2.7 em ordem. Em 2.4, usar 2.4.1 se a cor já existe para o tecido; senão, 2.4.2.
Condição prévia: o tecido precisa estar ativo no Catálogo.
```

Evidência: [manual](../manual-do-usuario.md), seção 8.1; [PR #122](https://github.com/connect-crm-lr/connect-crm/pull/122) (sugestão de cores e confirmação de cor nova).

### Tarefa 3 — Fechar uma negociação e registrar a venda

```text
3. Fechar uma negociação e registrar a venda
   3.1 Abrir o Funil
   3.2 Mover o cartão para "Fechada"
       3.2.1 Arrastar o cartão até a coluna
       3.2.2 ou escolher a etapa no campo do cartão e confirmar "Mover para Fechada?"
   3.3 Responder "Criar pedido para este cliente?" com "Criar pedido"
   3.4 Montar o pedido (o cliente já vem escolhido)
       3.4.1 Escolher o tecido e a cor
       3.4.2 Informar a metragem e clicar em "Adicionar Tecido"
       3.4.3 Repetir 3.4.1 e 3.4.2 para cada tecido
   3.5 Escolher a forma de pagamento e marcar "Pago no ato", se for o caso
   3.6 Conferir o resumo e o total
   3.7 Clicar em "Finalizar e Criar Pedido"

Plano 3: fazer 3.1 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.7.
Se em 3.3 a resposta for "Agora não", o pedido pode ser criado depois pelo menu Novo Pedido (começando em 3.4, escolhendo o cliente).
Se em 3.7 aparecer "Estoque insuficiente", voltar a 3.4 e ajustar a metragem: nada foi gravado.
```

Evidência: [manual](../manual-do-usuario.md), seções 6.2, 6.3 e 9; [AGENTS.md](../../AGENTS.md), seções 6.1 e 6.3.

## 3. Mapa de navegação

As rotas estão em `frontend/src/routes/AppRoutes.jsx`. As telas do sistema só abrem com login (`RotaProtegida`); sem sessão, o usuário volta para o login.

```mermaid
flowchart TD
    L["/ Landing"] -->|Acessar o sistema| LG["/login"]
    LG -->|Esqueci minha senha| RS["/recuperar-senha"]
    RS -->|Voltar ao login| LG
    LG -->|login certo| D["/dashboard"]

    subgraph Sistema["Telas com login (menu lateral)"]
        D
        C["/clientes"]
        F["/funil"]
        CA["/catalogo"]
        E["/estoque"]
        NP["/novo-pedido"]
        H["/historico-vendas"]
    end

    C -->|Ver ficha| FC["Ficha do cliente (modal):<br/>Dados, Interações, Follow-ups, Pedidos"]
    F -->|Fechada → Criar pedido| NP
    D -.->|Sair, com confirmação| LG
```

| Rota | Tela | Acesso |
|---|---|---|
| `/` | Landing (apresentação do sistema) | Pública |
| `/login` | Login | Pública |
| `/recuperar-senha` | Recuperar senha | Pública |
| `/dashboard` | Dashboard | Com login |
| `/clientes` | Clientes e ficha do cliente | Com login |
| `/funil` | Funil de negociações | Com login |
| `/catalogo` | Catálogo de tecidos | Com login |
| `/estoque` | Estoque | Com login |
| `/novo-pedido` | Novo Pedido | Com login |
| `/historico-vendas` | Histórico de Vendas | Com login |
| Qualquer outra | Redireciona para o Dashboard (com sessão) ou para o login | — |

O menu lateral leva a todas as telas com login. No computador ele pode ser recolhido; no celular vira gaveta ([PR #117](https://github.com/connect-crm-lr/connect-crm/pull/117)).

## 4. Diálogos de confirmação

As confirmações usam o mesmo componente, `CaixaConfirmacao`, menos a pergunta "Criar pedido para este cliente?", que tem modal próprio no `Funil.jsx`. Na `CaixaConfirmacao`, o foco começa em **Cancelar**, para um Enter sem querer não confirmar, e a tecla Esc cancela.

| Ação | Título | Mensagem | Onde |
|---|---|---|---|
| Sair | Sair do sistema? | "Você vai precisar entrar de novo para continuar." | `Sidebar.jsx` |
| Mover negociação pelo campo de etapa | Mover negociação | "Mover para ‹etapa›?" | `Funil.jsx` |
| Negociação entra em Fechada | Criar pedido para este cliente? | Botões "Criar pedido" e "Agora não" | `Funil.jsx` |
| Marcar pedido como pago | Marcar como pago | "Marcar o pedido ‹nº› como pago?" | `AbaPedidos.jsx` |
| Cancelar pedido | Cancelar pedido | "Cancelar o pedido ‹nº›? A metragem volta ao estoque e o cancelamento é definitivo." | `AbaPedidos.jsx` |
| Desativar cliente | Desativar cliente | "Desativar o cliente ‹nome›? Ele some das listagens e não poderá receber pedidos nem negociações até ser reativado." | `FichaCliente.jsx` |
| Desativar tecido | Desativar tecido | "Desativar o tecido ‹nome›? Ele deixa de aparecer no catálogo e no estoque." | `Catalogo.jsx` |
| Excluir tag | Excluir tag | "A tag ‹nome› está em ‹n› clientes. Excluir remove a tag desses clientes. Deseja excluir?" | `Clientes.jsx` |
| Cor nova no estoque | Criar cor nova? | "A cor ‹cor› ainda não existe para o tecido ‹tecido›. Criar como cor nova?" | `Estoque.jsx` |

Cada mensagem diz a **consequência** da ação (o que some, o que volta, o que é definitivo), não só "Tem certeza?".

## 5. Diálogos de erro

| Situação | Mensagem | Onde aparece | Origem |
|---|---|---|---|
| Campo obrigatório vazio | Ex.: "O nome é obrigatório", "A cor é obrigatória" | Abaixo do campo, ligada a ele por `aria-describedby` | Validação dos DTOs no back-end; [PR #120](https://github.com/connect-crm-lr/connect-crm/pull/120) |
| Login errado | "E-mail ou senha inválidos", sem dizer qual dos dois errou | No formulário de login, como alerta | `CredenciaisInvalidasException` |
| Venda acima do saldo | "Estoque insuficiente: ‹tecido› ‹cor› tem ‹n› m"; nada é gravado | No Novo Pedido | `PedidoService` (regra 6.1 do AGENTS) |
| API fora do ar | "Não foi possível falar com o servidor. Verifique sua conexão e tente de novo." | Login e Histórico de Vendas | `Login.jsx`, `HistoricoVendas.jsx` |
| Recuperar senha | Aviso fixo de que esta versão não envia e-mail, com orientação para falar com o responsável pelo sistema | Tela Recuperar senha | [PR #122](https://github.com/connect-crm-lr/connect-crm/pull/122) |

As mensagens de erro da API seguem um formato único (status, mensagem e campos), e o `GlobalExceptionHandler` transforma cada tipo de erro nesse formato ([arquitetura-e-infraestrutura.md](../arquitetura-e-infraestrutura.md), seção 2.4).

## 6. Princípios de diálogo aplicados

| Princípio | Como aparece no sistema |
|---|---|
| Prevenção de erros | Confirmação antes de ações que apagam ou mudam estado; foco inicial em Cancelar; sugestão de cores existentes |
| Consequência clara | As mensagens dizem o que vai acontecer ("a metragem volta ao estoque") |
| Erro perto da causa | Validação abaixo do campo, não num alerta genérico |
| Linguagem do usuário | Termos do ramo: metro, cor, mostruário, follow-up explicado como "retorno" no manual |
| Atalho para o próximo passo | Fechar a negociação já oferece criar o pedido, com o cliente preenchido |

## 7. Referências

- [manual-do-usuario.md](../manual-do-usuario.md), seções 2 a 11.
- [AGENTS.md](../../AGENTS.md), seções 6 e 7.
- `frontend/src/routes/AppRoutes.jsx`, `frontend/src/components/CaixaConfirmacao.jsx` e as telas em `frontend/src/pages/`.
- [avaliacao-heuristica.md](../avaliacao-heuristica.md), heurísticas H5 (prevenção de erros) e H9 (recuperação de erros).
- ANNETT, J.; DUNCAN, K. D. Task analysis and training design. *Occupational Psychology*, v. 41, 1967 (origem da HTA).
- BARBOSA, S. D. J.; SILVA, B. S. *Interação Humano-Computador*. Rio de Janeiro: Elsevier, 2010.
