# IHC 05 — Acessibilidade

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Interface Humano-Computador (IHC)  
**Responsável:** Maria Eduarda Martins Passos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Data de consulta ao repositório:** 05/12/2026

## 1. Objetivo

Este documento apresenta uma verificação dos recursos de acessibilidade identificados no Connect CRM, considerando critérios relacionados às Diretrizes de Acessibilidade para Conteúdo Web (WCAG).

A análise foi baseada no código do frontend, nos registros de Pull Requests, no manual do usuário e na avaliação heurística. O objetivo é mostrar quais recursos foram implementados, quais possuem evidências e quais ainda precisam de testes ou melhorias.

**Importante:** este checklist não representa uma certificação de conformidade WCAG. Alguns critérios foram verificados no código ou em testes automatizados, mas outros dependem de testes específicos com tecnologias assistivas e usuários.

## 2. Checklist de acessibilidade

| Critério / referência WCAG | Como o Connect CRM atende | Evidência | Situação |
|---|---|---|---|
| 1.3.1 — Informações e relações | Os formulários possuem rótulos associados aos campos por `htmlFor` e `id`. | [PR #120](https://github.com/connect-crm-lr/connect-crm/pull/120); `frontend/src/pages/Login.jsx` | Implementado nos formulários listados no PR. |
| 3.3.2 — Rótulos ou instruções | Os campos apresentam rótulos para identificar o dado que deve ser informado. | [PR #120](https://github.com/connect-crm-lr/connect-crm/pull/120) | Implementado nos formulários listados no PR. |
| 3.3.1 — Identificação de erros | Os formulários apresentam mensagens de validação abaixo dos campos com problemas. | [PR #120](https://github.com/connect-crm-lr/connect-crm/pull/120); `frontend/src/pages/Login.jsx` | Implementado nos fluxos verificados. |
| 4.1.2 — Nome, função e valor | Os campos recebem identificação programática e as mensagens de erro são associadas por `aria-describedby`. O estado inválido é indicado com `aria-invalid`. | [PR #120](https://github.com/connect-crm-lr/connect-crm/pull/120); `frontend/src/pages/Login.jsx` | Implementado nos formulários listados. |
| 4.1.3 — Mensagens de status | A mensagem geral de erro no login utiliza `role="alert"`. | `frontend/src/pages/Login.jsx` | Implementado no login; não comprova cobertura de todas as mensagens do sistema. |
| 2.1.1 — Teclado | A caixa de confirmação pode ser fechada com Esc e permite navegação por teclado. O foco inicial fica no botão “Cancelar”. | `frontend/src/components/CaixaConfirmacao.jsx`; `docs/avaliacao-heuristica.md` | Verificado para os fluxos de confirmação descritos na avaliação. |
| 2.4.7 — Foco visível | O botão de recolher/expandir o menu apresenta contorno de foco ao navegar pelo teclado. | `frontend/src/components/Sidebar.jsx`; `docs/avaliacao-heuristica.md` | Verificado no menu lateral. |
| 1.4.3 — Contraste mínimo | A avaliação mediu o contraste dos textos. A maior parte dos textos verificados passou, mas foram registrados pontos abaixo de 4,5:1. | `docs/avaliacao-heuristica.md` — problemas G1 e H3 | Parcial; há pontos identificados para melhoria. |
| 1.4.10 — Refluxo (Reflow) | As telas foram verificadas em larguras de 390 px, 768 px e 1440 px, sem rolagem horizontal da página nas situações avaliadas. | `docs/avaliacao-heuristica.md`, seção 7; [PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107) | Verificado nos tamanhos e telas descritos; não cobre todos os dispositivos. |
| 2.5.5 — Tamanho do alvo (critério AAA da WCAG 2.1) | A reformulação responsiva registra alvos de toque de 44 px nos componentes verificados. | [PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107); `docs/avaliacao-heuristica.md` | Verificado nos componentes descritos. |
| 2.3.3 — Animação de interações (critério AAA da WCAG 2.1) | As animações respeitam a preferência `prefers-reduced-motion` do sistema operacional. | [PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107); `frontend/src/pages/Apresentacao.jsx` | Implementado; a avaliação não representa certificação de conformidade. |
| 2.4.6 — Cabeçalhos e rótulos | As telas apresentam títulos e rótulos para orientar o preenchimento e a navegação. | `frontend/src/pages/Login.jsx`; manual do usuário | Evidência parcial; não foi realizada auditoria completa de todos os títulos e rótulos. |

## 3. Recursos implementados

### 3.1 Rótulos associados aos campos

O PR #120 corrigiu formulários que ainda não associavam corretamente os rótulos aos campos. Foram utilizados `htmlFor` e `id`, com identificadores gerados pelo `useId` do React para evitar repetição quando mais de um modal está aberto.

As mensagens de validação também foram associadas aos campos por `aria-describedby`. Dessa forma, o campo e sua mensagem de erro ficam relacionados programaticamente.

Os formulários incluídos na correção foram:

- Novo e Editar Cliente.
- Novo e Editar Tecido.
- Registrar entrada no Estoque.
- Novo Pedido.
- Registrar interação.
- Novo Follow-up.

**Evidência:** [PR #120 — rótulos ligados aos campos dos formulários](https://github.com/connect-crm-lr/connect-crm/pull/120).

### 3.2 Mensagens de erro

O sistema apresenta mensagens de validação próximas aos campos que precisam de correção. No login, a mensagem geral de erro utiliza `role="alert"`, permitindo que tecnologias assistivas identifiquem a mensagem como um alerta.

No código do login também são utilizados `aria-invalid` e `aria-describedby` para os erros específicos de e-mail e senha.

**Evidência:** `frontend/src/pages/Login.jsx`.

### 3.3 Navegação por teclado e foco

As caixas de confirmação possuem opção de cancelamento e podem ser fechadas pela tecla Esc. A avaliação heurística também registra o foco inicial no botão “Cancelar”, evitando que uma ação de confirmação seja selecionada por padrão.

No menu lateral, o botão de recolher e expandir possui rótulos acessíveis, `aria-expanded` e `aria-controls`. A avaliação registrou contorno de foco de 2 px no botão durante a navegação por teclado.

**Evidências:**
- `frontend/src/components/CaixaConfirmacao.jsx`.
- `frontend/src/components/Sidebar.jsx`.
- [PR #117 — confirmação ao sair e menu lateral recolhível](https://github.com/connect-crm-lr/connect-crm/pull/117).
- `docs/avaliacao-heuristica.md`.

### 3.4 Responsividade

A interface foi adaptada para computador, tablet e celular. Entre as mudanças estão:

- Menu lateral que se transforma em gaveta no celular.
- Tabelas apresentadas como cartões em telas menores.
- Modais adaptados para o formato de folha inferior no celular.
- Campos com fonte de pelo menos 16 px nos tamanhos de celular e tablet avaliados.
- Alvos de toque de 44 px nos componentes verificados.

A avaliação de responsividade utilizou o WebKit do Playwright em 390 px, 768 px e 1440 px. O documento da avaliação informa que essa verificação não substitui testes em aparelhos reais.

**Evidências:** [PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107) e seção 7 de `docs/avaliacao-heuristica.md`.

### 3.5 Redução de movimento

As animações da interface respeitam a preferência de redução de movimento configurada no sistema operacional, por meio de `prefers-reduced-motion`.

Na landing page, por exemplo, essa preferência é consultada no frontend para ajustar o comportamento da animação de costura.

**Evidências:** `frontend/src/pages/Apresentacao.jsx` e [PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107).

## 4. Pontos que precisam de melhoria ou validação

A documentação do projeto também registra limitações que precisam ser consideradas:

- **Contraste:** a avaliação heurística identificou textos abaixo da referência de 4,5:1, incluindo os textos de exemplo do login (G1) e o valor de pedido cancelado no Histórico (H3). Esses pontos precisam de ajuste e nova medição.
- **Leitores de tela:** não foram realizados testes completos com VoiceOver ou TalkBack. A avaliação conferiu alguns atributos, rótulos e comportamentos de foco, mas isso não substitui o teste com leitores de tela.
- **Dispositivos reais:** a checagem no WebKit foi feita pelo Playwright. Ainda é necessário validar o comportamento em um iPhone real e em outros aparelhos e navegadores.
- **Testes com usuários:** não foi realizada uma avaliação de acessibilidade com pessoas que utilizam tecnologias assistivas.
- **Cobertura dos componentes:** as evidências de teclado e foco disponíveis se referem aos fluxos descritos na avaliação. Não há comprovação de que todos os caminhos e componentes tenham sido auditados.

## 5. Conclusão

O Connect CRM possui recursos importantes de acessibilidade, como rótulos associados aos campos, mensagens de validação relacionadas aos formulários, identificação de erros, navegação por teclado em caixas de confirmação, foco visível em componentes verificados, responsividade e respeito à preferência por redução de movimento.

Mesmo com esses recursos, ainda existem pontos que precisam de melhoria e validação, principalmente contraste de alguns textos e testes com leitores de tela e dispositivos reais.

Por isso, o sistema apresenta implementações e evidências de acessibilidade, mas este documento não declara conformidade total com a WCAG.

## 6. Referências e evidências

- [PR #107 — Nova interface e responsividade](https://github.com/connect-crm-lr/connect-crm/pull/107).
- [PR #117 — Confirmação ao sair e menu lateral recolhível](https://github.com/connect-crm-lr/connect-crm/pull/117).
- [PR #120 — Rótulos associados aos campos](https://github.com/connect-crm-lr/connect-crm/pull/120).
- [Avaliação heurística completa](../avaliacao-heuristica.md).
- [Manual do usuário](../manual-do-usuario.md).
- [WCAG — Web Content Accessibility Guidelines](https://www.w3.org/WAI/standards-guidelines/wcag/).
