# IHC 03 — Prototipação

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Interface Humano-Computador (IHC)  
**Responsável:** Maria Eduarda Martins Passos  
**Versão de referência:** tag `v1.0.0` (commit `bc8fff6`, na `main`)  
**Data de consulta ao repositório:** 05/12/2026

## 1. Objetivo

Este documento registra a evolução da interface do Connect CRM, desde a primeira estrutura de telas até a interface visual utilizada na versão 1.0. O objetivo da prototipação foi organizar as informações e os caminhos principais do sistema para facilitar o trabalho do revendedor de tecidos.

O Connect CRM foi desenvolvido para a LR Representações. O sistema reúne cadastro de clientes, interações, follow-ups, negociações, catálogo de tecidos, estoque em metros, pedidos e histórico de vendas.

## 2. Evolução da interface

A evolução registrada começa no protótipo das telas de acesso no Figma Make, passa pela estrutura inicial com telas e dados simulados e chega à reformulação visual da interface.

| Etapa registrada | O que foi desenvolvido | Evidência |
|---|---|---|
| Protótipo no Figma | Protótipo navegável das telas de login e de recuperação de senha, feito no Figma Make. O TAP prevê a entrega "Protótipo das principais telas" para 24/08/2026. | [Figma Make — Connect CRM Login Screens](https://www.figma.com/make/k8IhNJsIPQCNV4Fy0qmfEG/Connect-CRM-Login-Screens?t=4OgDW078AcNVNEyC-1); documento *Modelo de projeto de software*, seção 8 |
| Estrutura inicial | Projeto React com Vite, rotas, menu lateral e telas iniciais com dados simulados. Novo Pedido e Histórico ainda eram espaços reservados. | [PR #10 — estrutura base e telas mockadas](https://github.com/connect-crm-lr/connect-crm/pull/10) |
| Reformulação visual | Nova identidade visual relacionada ao ramo de tecidos, atualização das telas, landing page, login e adaptação para celular e tablet. | [PR #107 — nova interface](https://github.com/connect-crm-lr/connect-crm/pull/107) |
| Landing na página inicial | A rota `/` passou a exibir a apresentação pública do sistema. O acesso ao sistema acontece pelo botão de entrada. | [PR #108 — landing na raiz](https://github.com/connect-crm-lr/connect-crm/pull/108) |
| Ajustes após avaliação | Título, subtítulo e botão principal da landing passaram a aparecer sem exigir rolagem. Também foram corrigidos problemas no registro de entrada do estoque e na tela de recuperação de senha. | [PR #122 — correções de usabilidade](https://github.com/connect-crm-lr/connect-crm/pull/122) |

## 3. Protótipos por nível de fidelidade

A interface foi registrada em três níveis de fidelidade. Cada nível responde a uma pergunta diferente.

| Nível | O que mostra | Material |
|---|---|---|
| Baixa fidelidade | O que cada tela precisa ter e em que ordem, sem cores nem identidade visual. | 7 esboços das telas principais (seção 3.1). |
| Média fidelidade | Aparência e navegação das telas de acesso, ainda com visual genérico. | Protótipo navegável no Figma Make (seção 3.2). |
| Alta fidelidade | Interface final, com identidade visual, dados e comportamento reais. | O sistema implementado na versão 1.0 (seção 3.3). |

### 3.1 Baixa fidelidade

Os esboços mostram a estrutura de cada tela: menu, títulos, campos, botões, tabelas e áreas de conteúdo. Eles usam só tons de cinza, caixas e linhas no lugar de textos, porque o objetivo é discutir a organização da tela, e não a aparência.

Os esboços foram desenhados ao final do projeto, para registrar a estrutura das telas principais. Eles seguem a organização definida na estrutura inicial do frontend ([PR #10](https://github.com/connect-crm-lr/connect-crm/pull/10)) e as necessidades levantadas no [IHC 01](01-analise-contextual-e-persona.md). Todos seguem o mesmo padrão:

- moldura de navegador, com o menu lateral fixo à esquerda (exceto no login);
- números nos elementos principais, explicados na legenda abaixo de cada esboço;
- nenhuma cor, foto ou texto real: um retângulo com X indica imagem, e barras cinzas indicam texto.

![Esboço de baixa fidelidade da tela de login](../img/ihc/baixa-fidelidade-login.png)

*Figura 1 — Esboço 1: Login. A tela fica dividida entre uma imagem ilustrativa e o formulário, com um único botão principal.*

![Esboço de baixa fidelidade do Dashboard](../img/ihc/baixa-fidelidade-dashboard.png)

*Figura 2 — Esboço 2: Dashboard. Os indicadores ficam no topo, e as pendências do dia ocupam a maior área, porque são a primeira coisa que o revendedor precisa resolver.*

![Esboço de baixa fidelidade da tela de Clientes](../img/ihc/baixa-fidelidade-clientes.png)

*Figura 3 — Esboço 3: Clientes. Busca, filtro por tags e ações rápidas (WhatsApp e ficha) na própria lista.*

![Esboço de baixa fidelidade da ficha do cliente](../img/ihc/baixa-fidelidade-ficha-cliente.png)

*Figura 4 — Esboço 4: Ficha do cliente. A ficha abre ao lado da lista, com abas para dados, interações, follow-ups e pedidos.*

![Esboço de baixa fidelidade do Funil de negociações](../img/ihc/baixa-fidelidade-funil.png)

*Figura 5 — Esboço 5: Funil de negociações. Uma coluna por etapa, com cartões que mudam de etapa pelo seletor ou arrastando.*

![Esboço de baixa fidelidade da tela de Estoque](../img/ihc/baixa-fidelidade-estoque.png)

*Figura 6 — Esboço 6: Estoque. Uma linha por tecido e cor, com a metragem em barra e o aviso de estoque baixo.*

![Esboço de baixa fidelidade da tela de Novo Pedido](../img/ihc/baixa-fidelidade-novo-pedido.png)

*Figura 7 — Esboço 7: Novo Pedido. Três blocos numerados (cliente, itens e pagamento) e o resumo sempre visível à direita.*

### 3.2 Média fidelidade

A média fidelidade já mostra a aparência e a navegação das telas, mas ainda sem a identidade visual final.

No Connect CRM, esse nível é o protótipo navegável feito no Figma Make, citado na seção 8 (*Especificação de interface*) do documento *Modelo de projeto de software*. Ele está na versão 3 do arquivo e tem duas telas:

- **Login:** logo, campos de e-mail e senha (com botão para mostrar a senha), link "Esqueci minha senha" e botão "Entrar".
- **Recuperar senha:** campo de e-mail, botão "Enviar link de recuperação" e link "Voltar para o login".

O protótipo já define a posição dos elementos, os textos e a navegação entre as duas telas. O visual ainda é genérico, com fundo cinza claro e botões em roxo. A paleta e as fontes do ramo de tecidos só chegaram na alta fidelidade (seção 4.1).

**Evidência:** [Figma Make — Connect CRM Login Screens](https://www.figma.com/make/k8IhNJsIPQCNV4Fy0qmfEG/Connect-CRM-Login-Screens?t=4OgDW078AcNVNEyC-1) (acesso público, conferido em 05/12/2026).

![Protótipo da tela de login no Figma Make](../img/ihc/figma-prototipo-login.png)

*Figura 8 — Protótipo da tela de login (Figma Make).*

![Protótipo da tela de recuperação de senha no Figma Make](../img/ihc/figma-prototipo-recuperar-senha.png)

*Figura 9 — Protótipo da tela de recuperação de senha (Figma Make).*

O protótipo cobre só as telas de acesso. As demais telas passaram dos esboços (seção 3.1) direto para a implementação, a partir da estrutura inicial do PR #10.

### 3.3 Alta fidelidade

A alta fidelidade é a interface implementada na versão 1.0, publicada e usada no teste de aceitação. Ela tem identidade visual, tipografia, cores, componentes e comportamento finais. O PR #107 registra a reformulação visual e a adaptação responsiva do sistema.

As principais características são:

- Paleta com tons de índigo, linho e papel, com vinho, musgo e ocre como cores de destaque.
- Tipografia Cormorant Garamond nos títulos e Source Sans 3 nos textos e números.
- Identidade visual inspirada em tecidos, com logo e elementos que lembram costura.
- Telas de Dashboard, Clientes, Funil, Catálogo, Estoque, Novo Pedido e Histórico de Vendas.
- Login e recuperação de senha com elementos visuais relacionados ao mostruário de tecidos.
- Layout adaptado para computador, tablet e celular.

A landing page também apresenta uma animação de costura. Depois da correção registrada no PR #122, o título, o subtítulo e o botão “Acessar o sistema” ficam visíveis no primeiro quadro, sem depender da rolagem.

Comparando com os esboços da seção 3.1, a estrutura de cada tela foi mantida: as mesmas áreas aparecem nos mesmos lugares, agora com a identidade visual e os dados reais.

![Landing page do Connect CRM](../img/manual/01-landing.png)

*Figura 10 — Landing page.*

![Tela de login](../img/manual/02-login.png)

*Figura 11 — Login (compare com o Esboço 1 e com a Figura 8).*

![Dashboard](../img/manual/03-dashboard.png)

*Figura 12 — Dashboard (compare com o Esboço 2).*

![Lista de clientes](../img/manual/04-clientes.png)

*Figura 13 — Clientes (compare com o Esboço 3).*

![Ficha do cliente](../img/manual/06-ficha-dados.png)

*Figura 14 — Ficha do cliente (compare com o Esboço 4).*

![Funil de negociações](../img/manual/12-funil.png)

*Figura 15 — Funil de negociações (compare com o Esboço 5).*

![Tela de estoque](../img/manual/16-estoque.png)

*Figura 16 — Estoque (compare com o Esboço 6).*

![Novo Pedido](../img/manual/18b-novo-pedido-preenchido.png)

*Figura 17 — Novo Pedido (compare com o Esboço 7).*

![Catálogo de tecidos](../img/manual/14-catalogo.png)

*Figura 18 — Catálogo de tecidos.*

As figuras 10 a 18 são capturas da interface documentada no [manual do usuário](../manual-do-usuario.md).

## 4. O que mudou durante a evolução

| Aspecto | Estrutura inicial | Interface atual |
|---|---|---|
| Identidade visual | Estrutura inicial do frontend, com telas e dados simulados. | Identidade visual própria, relacionada ao ramo de tecidos. |
| Landing page | Não fazia parte da experiência inicial registrada no PR #10. | Página pública de apresentação na rota `/`. |
| Telas do sistema | Algumas telas ainda eram espaços reservados. | Fluxos principais implementados e integrados ao sistema. |
| Responsividade | Não há comprovação, no PR #10, da adaptação final atual. | Menu, tabelas e modais adaptados para celular e tablet. |
| Confirmações | A primeira estrutura ainda não tinha o padrão visual atual de confirmações. | Confirmações dentro do sistema, com opções de cancelar e fechar pelo teclado. |
| Movimento e animações | Não há registro de uma identidade animada nessa etapa. | Animações relacionadas à costura, respeitando a preferência por redução de movimento. |

### 4.1 Do protótipo do Figma para a versão 1.0

| Aspecto | Protótipo (Figma Make) | Versão 1.0 |
|---|---|---|
| Escopo | Só login e recuperação de senha. | Todas as telas do MVP, mais a landing page. |
| Identidade visual | Visual genérico: fundo cinza claro e botões em roxo. | Paleta própria do ramo de tecidos (índigo, linho, papel, vinho, musgo e ocre) e fontes Cormorant Garamond e Source Sans 3 ([PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107)). |
| Recuperação de senha | Prometia enviar um link por e-mail. | Informa que esta versão não envia e-mail e orienta a falar com o responsável pelo sistema ([PR #122](https://github.com/connect-crm-lr/connect-crm/pull/122), problema R1 da avaliação heurística). |

## 5. Responsividade

A reformulação registrada no PR #107 incluiu ajustes para diferentes tamanhos de tela:

- **Computador:** menu lateral completo, com opção de recolher a navegação em telas a partir de 1024 px.
- **Tablet:** menu com ícones e conteúdo adaptado à largura disponível.
- **Celular:** menu em formato de gaveta, tabelas apresentadas como cartões e modais em formato de folha inferior.
- **Alvos de toque:** componentes interativos com tamanho mínimo de 44 px nos ajustes documentados.

A avaliação de responsividade no WebKit, registrada em `docs/avaliacao-heuristica.md`, verificou larguras de 390 px, 768 px e 1440 px. O documento ressalta que o teste no WebKit não substitui a validação em um iPhone real.

## 6. Resultado

A interface do Connect CRM foi registrada nos três níveis de fidelidade: os esboços de baixa fidelidade definem a estrutura das telas principais, o protótipo do Figma Make mostra a aparência e a navegação das telas de acesso, e a versão 1.0 implementada é a alta fidelidade, com identidade visual própria, funcionalidades integradas e adaptação para diferentes dispositivos.

O histórico dos PRs #10, #107, #108 e #122 registra as principais mudanças entre esses níveis.

## 7. Referências

- [Figma Make — Connect CRM Login Screens](https://www.figma.com/make/k8IhNJsIPQCNV4Fy0qmfEG/Connect-CRM-Login-Screens?t=4OgDW078AcNVNEyC-1).
- Documento *Modelo de projeto de software* da equipe, seções 3 (TAP) e 8 (Especificação de interface).
- [PR #10 — Estrutura base, layout e telas mockadas](https://github.com/connect-crm-lr/connect-crm/pull/10).
- [PR #107 — Nova interface e responsividade](https://github.com/connect-crm-lr/connect-crm/pull/107).
- [PR #108 — Landing page na raiz do site](https://github.com/connect-crm-lr/connect-crm/pull/108).
- [PR #122 — Correções de usabilidade](https://github.com/connect-crm-lr/connect-crm/pull/122).
- [Manual do usuário](../manual-do-usuario.md).
- [Avaliação heurística](../avaliacao-heuristica.md).
