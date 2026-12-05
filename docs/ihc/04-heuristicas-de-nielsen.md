# IHC 04 — Heurísticas de Nielsen

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Interface Humano-Computador (IHC)  
**Responsável:** Maria Eduarda Martins Passos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Avaliação original:** 03/12/2026

## 1. Objetivo

Este documento apresenta um resumo da avaliação de usabilidade do Connect CRM, realizada com base nas 10 heurísticas de Jakob Nielsen. A avaliação buscou identificar dificuldades de uso nas telas e organizar os ajustes por prioridade.

A avaliação completa está disponível em [`docs/avaliacao-heuristica.md`](../avaliacao-heuristica.md).

## 2. Método utilizado

Foram avaliadas as principais telas do sistema: landing page, login, recuperação de senha, Dashboard, Clientes, ficha do cliente e seus modais, Funil, Catálogo, Estoque, Novo Pedido e Histórico de Vendas. Também foram verificadas as alterações de menu lateral recolhível e confirmação ao sair, registradas no PR #117.

Cada tela foi analisada considerando as 10 heurísticas de Nielsen. Os problemas identificados receberam uma nota de gravidade de 0 a 4.

**Ambiente e ferramentas:**

- Dados fictícios de demonstração, em ambiente descartável.
- Navegador Chromium com Playwright, em 1440 × 900 px.
- WebKit do Playwright para a verificação de responsividade em 390 px, 768 px e 1440 px.
- Medições de contraste, tamanho dos alvos e rolagem.

A avaliação foi realizada por uma pessoa e não incluiu teste com usuários. Portanto, os resultados representam problemas identificados na inspeção das telas, e não uma medida de satisfação dos usuários.

### 2.1 As 10 heurísticas avaliadas

1. Visibilidade do estado do sistema.
2. Correspondência entre o sistema e o mundo real.
3. Controle e liberdade do usuário.
4. Consistência e padrões.
5. Prevenção de erros.
6. Reconhecimento em vez de memorização.
7. Flexibilidade e eficiência de uso.
8. Design estético e minimalista.
9. Ajudar o usuário a reconhecer, diagnosticar e corrigir erros.
10. Ajuda e documentação.

### 2.2 Escala de gravidade

| Nota | Classificação | Significado |
|---|---|---|
| 0 | Não é um problema | Não representa um problema de usabilidade. |
| 1 | Cosmético | Correção de baixa prioridade, se houver tempo. |
| 2 | Menor | Problema de baixa prioridade. |
| 3 | Maior | Problema importante, com prioridade alta de correção. |
| 4 | Catastrófico | Deve ser corrigido antes do uso do sistema. |

## 3. Resultado da avaliação

A avaliação original registrou 32 problemas. Após a análise, três problemas de gravidade 3 que dependiam somente do frontend foram corrigidos no PR #122.

| Gravidade | Encontrados originalmente | Corrigidos no PR #122 | Restantes após o PR #122 |
|---|---:|---:|---:|
| 4 — Catastrófico | 0 | 0 | 0 |
| 3 — Maior | 4 | 3 | 1 |
| 2 — Menor | 13 | 0 | 13 |
| 1 — Cosmético | 15 | 0 | 15 |
| **Total** | **32** | **3** | **29** |

Os 29 itens restantes representam os problemas não identificados como corrigidos pelo PR #122. Isso não significa que todos tenham sido reavaliados individualmente depois desse PR.

## 4. Principais problemas encontrados

Os quatro problemas inicialmente classificados como gravidade 3 foram:

| ID | Tela | Problema identificado | Situação |
|---|---|---|---|
| L1 | Landing | Título e botão principal só apareciam depois de rolar a página. | Corrigido no PR #122. |
| R1 | Recuperar senha | A tela informava que enviaria um link por e-mail, mas o envio não existia nessa versão. | Corrigido no PR #122. |
| E1 | Estoque | O campo de cor permitia digitação livre, podendo criar uma nova linha de estoque por erro de escrita. | Corrigido no PR #122. |
| K1 | Catálogo | A foto do tecido só podia ser informada por URL, sem opção de enviar uma imagem do aparelho. | Pendente para a v1.1.0, conforme o PR #122. |

Entre os problemas de gravidade 2, foram identificados:

- Falta de opção para desfazer algumas ações, como concluir uma pendência ou mover um cartão no Funil.
- Busca de clientes limitada ao nome.
- Seletor de cliente sem campo de pesquisa no Funil e no Novo Pedido.
- Falta de orientação sobre a busca exata por número no Histórico de Vendas.
- Ausência de uma área de ajuda dentro do sistema.
- Falta de aviso imediato quando a metragem informada ultrapassa o saldo disponível.

Entre os problemas cosméticos, foram observados pontos de contraste, organização de botões, apresentação de informações e pequenos ajustes de interface. A lista completa, com os IDs e as sugestões de correção, está no documento da avaliação.

## 5. Correções realizadas

O PR #122 corrigiu três dos quatro problemas de gravidade 3 que dependiam somente do frontend.

### 5.1 Landing page — L1

**Antes:** o conteúdo principal da landing dependia de uma rolagem longa para aparecer.

**Depois:** título, subtítulo e botão “Acessar o sistema” passaram a aparecer já no primeiro quadro, em diferentes tamanhos de tela. A animação de costura foi mantida como elemento visual, com trajeto mais curto.

### 5.2 Recuperação de senha — R1

**Antes:** a tela informava que um link seria enviado por e-mail, embora o envio não estivesse disponível.

**Depois:** a tela passou a informar que esta versão não envia e-mails e orienta o usuário a falar com o responsável pelo sistema. Também apresenta o botão “Voltar ao login”.

### 5.3 Registro de entrada no estoque — E1

**Antes:** o campo de cor era livre. Um erro de digitação poderia criar uma nova cor e dividir o saldo do estoque.

**Depois:** o campo passou a sugerir as cores já cadastradas para o tecido. Ao selecionar uma cor existente, o código correspondente é preenchido. Quando a cor ainda não existe, o sistema pede confirmação antes de criá-la.

### 5.4 Item que permaneceu pendente — K1

A possibilidade de enviar uma foto diretamente do aparelho ainda não foi implementada. O PR #122 registra essa melhoria para a versão 1.1.0.

## 6. Pontos positivos observados

A avaliação também identificou características positivas na interface:

- Linguagem em português e termos próximos da rotina de quem trabalha com venda de tecidos.
- Mensagens de erro da API que explicam o problema e orientam o usuário.
- Caixas de confirmação com descrição da consequência e opção de cancelar.
- Navegação adaptada para computador, tablet e celular.
- Campos com fonte de pelo menos 16 px em celulares e tablets, conforme a avaliação.
- Alvos de toque de 44 px nos componentes verificados.
- Respeito à preferência do sistema operacional por redução de movimento.
- A maioria dos textos avaliados apresentou contraste adequado na medição registrada.

## 7. Limitações da avaliação

A avaliação possui algumas limitações que precisam ser consideradas:

- Foi realizada por uma única pessoa; o método recomenda de três a cinco avaliadores.
- Não houve teste com usuários durante a inspeção heurística.
- Não foram realizados testes com leitores de tela, como VoiceOver e TalkBack.
- O WebKit do Playwright não substitui um teste em aparelho iPhone real.
- Não foram avaliadas listas com centenas de registros nem todos os fluxos que gravam dados.

O teste de aceitação com o revendedor foi registrado separadamente em [`docs/teste-aceitacao.md`](../teste-aceitacao.md). Nesse teste, as cinco tarefas propostas foram concluídas e a nota SUS foi 90. Esse resultado é um registro de aceitação separado da avaliação heurística.

## 8. Conclusão

A avaliação permitiu identificar pontos de melhoria na usabilidade do Connect CRM e organizar as correções por gravidade. O PR #122 resolveu três problemas importantes, enquanto a possibilidade de enviar fotos do aparelho para o Catálogo permaneceu planejada para uma versão futura.

A avaliação completa, incluindo os problemas por tela, os prints, as sugestões e os detalhes do método, pode ser consultada em [`docs/avaliacao-heuristica.md`](../avaliacao-heuristica.md).

## 9. Referências e evidências

- [Avaliação heurística completa — issue #34](../avaliacao-heuristica.md).
- [PR #124 — inclusão da avaliação heurística](https://github.com/connect-crm-lr/connect-crm/pull/124).
- [PR #122 — correções dos problemas de gravidade 3](https://github.com/connect-crm-lr/connect-crm/pull/122).
- [PR #117 — confirmação ao sair e menu lateral recolhível](https://github.com/connect-crm-lr/connect-crm/pull/117).
- [Teste de aceitação e usabilidade](../teste-aceitacao.md).
- Nielsen, J. *10 Usability Heuristics for User Interface Design*. Nielsen Norman Group.
- Nielsen, J. *Severity Ratings for Usability Problems*. Nielsen Norman Group.
