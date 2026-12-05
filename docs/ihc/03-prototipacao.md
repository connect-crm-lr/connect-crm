# IHC 03 — Prototipação

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Interface Humano-Computador (IHC)  
**Responsável:** Maria Eduarda Martins Passos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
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

A equipe tem um protótipo navegável no Figma Make, citado na seção 8 (*Especificação de interface*) do documento *Modelo de projeto de software*. Ele cobre as telas de login e de recuperação de senha. Não foram localizados arquivos que comprovem protótipos separados de baixa e média fidelidade. Por esse motivo, esses materiais não são apresentados como se tivessem sido encontrados.

### 3.1 Baixa fidelidade

A baixa fidelidade representa a organização inicial das informações e dos elementos de cada tela, sem preocupação com cores, imagens ou detalhes visuais.

**Situação da evidência:** não foi localizado no repositório um desenho em papel, esboço ou arquivo específico dessa etapa.

Para completar o registro, pode ser anexado um esboço inicial das telas principais, caso a equipe tenha esse material. Não se deve utilizar uma captura da versão final como se fosse um esboço de baixa fidelidade.

### 3.2 Média fidelidade

A média fidelidade apresenta a estrutura das telas com posicionamento de menus, campos, botões, tabelas e áreas de conteúdo, mas ainda sem todos os detalhes visuais da versão final.

**Situação da evidência:** o PR #10 comprova a implementação da estrutura inicial do frontend e de telas com dados simulados. Entretanto, o PR não comprova, por si só, a existência de wireframes ou protótipos intermediários separados.

A estrutura inicial pode ser consultada no histórico do projeto, mas deve ser identificada como primeira implementação, e não como wireframe, a menos que a equipe tenha o arquivo original.

### 3.3 Alta fidelidade

A alta fidelidade corresponde à interface com identidade visual, tipografia, cores, componentes e comportamento próximos do produto final.

No Connect CRM, o protótipo de alta fidelidade foi feito no Figma Make e está citado na seção 8 (*Especificação de interface*) do documento *Modelo de projeto de software*. É um protótipo navegável, na versão 3 do arquivo, com duas telas:

- **Login:** logo, campos de e-mail e senha (com botão para mostrar a senha), link "Esqueci minha senha" e botão "Entrar".
- **Recuperar senha:** campo de e-mail, botão "Enviar link de recuperação" e link "Voltar para o login".

**Evidência:** [Figma Make — Connect CRM Login Screens](https://www.figma.com/make/k8IhNJsIPQCNV4Fy0qmfEG/Connect-CRM-Login-Screens?t=4OgDW078AcNVNEyC-1) (acesso público, conferido em 05/12/2026).

![Protótipo da tela de login no Figma Make](../img/ihc/figma-prototipo-login.png)

*Figura 1 — Protótipo da tela de login (Figma Make).*

![Protótipo da tela de recuperação de senha no Figma Make](../img/ihc/figma-prototipo-recuperar-senha.png)

*Figura 2 — Protótipo da tela de recuperação de senha (Figma Make).*

O protótipo cobre só as telas de acesso. As demais telas foram definidas direto na implementação, a partir da estrutura inicial do PR #10.

### 3.4 Interface implementada na versão 1.0

A interface implementada na versão 1.0 é o resultado final da prototipação. O PR #107 registra a reformulação visual e a adaptação responsiva do sistema.

As principais características são:

- Paleta com tons de índigo, linho e papel, com vinho, musgo e ocre como cores de destaque.
- Tipografia Cormorant Garamond nos títulos e Source Sans 3 nos textos e números.
- Identidade visual inspirada em tecidos, com logo e elementos que lembram costura.
- Telas de Dashboard, Clientes, Funil, Catálogo, Estoque, Novo Pedido e Histórico de Vendas.
- Login e recuperação de senha com elementos visuais relacionados ao mostruário de tecidos.
- Layout adaptado para computador, tablet e celular.

A landing page também apresenta uma animação de costura. Depois da correção registrada no PR #122, o título, o subtítulo e o botão “Acessar o sistema” ficam visíveis no primeiro quadro, sem depender da rolagem.

**Evidências visuais disponíveis no repositório:**

![Landing page do Connect CRM](../img/manual/01-landing.png)

*Figura 3 — Landing page.*

![Tela de login](../img/manual/02-login.png)

*Figura 4 — Tela de login.*

![Dashboard](../img/manual/03-dashboard.png)

*Figura 5 — Dashboard.*

![Lista de clientes](../img/manual/04-clientes.png)

*Figura 6 — Tela de Clientes.*

![Funil de negociações](../img/manual/12-funil.png)

*Figura 7 — Funil de negociações.*

![Catálogo de tecidos](../img/manual/14-catalogo.png)

*Figura 8 — Catálogo de tecidos.*

![Tela de estoque](../img/manual/16-estoque.png)

*Figura 9 — Estoque.*

As imagens acima são capturas da interface documentada no manual do usuário. Elas comprovam a aparência das telas implementadas; o protótipo do Figma está na seção 3.3.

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

A interface do Connect CRM evoluiu de um protótipo das telas de acesso no Figma e de uma estrutura inicial de telas com dados simulados para uma aplicação com identidade visual própria, funcionalidades integradas e adaptação para diferentes dispositivos.

O protótipo do Figma Make e o histórico dos PRs #10, #107, #108 e #122 registram as principais mudanças dessa evolução. A alta fidelidade tem evidência (seção 3.3). Para completar os três níveis de fidelidade, falta anexar esboços de baixa fidelidade e wireframes de média fidelidade, se a equipe tiver esse material.

## 7. Referências

- [Figma Make — Connect CRM Login Screens](https://www.figma.com/make/k8IhNJsIPQCNV4Fy0qmfEG/Connect-CRM-Login-Screens?t=4OgDW078AcNVNEyC-1).
- Documento *Modelo de projeto de software* da equipe, seções 3 (TAP) e 8 (Especificação de interface).
- [PR #10 — Estrutura base, layout e telas mockadas](https://github.com/connect-crm-lr/connect-crm/pull/10).
- [PR #107 — Nova interface e responsividade](https://github.com/connect-crm-lr/connect-crm/pull/107).
- [PR #108 — Landing page na raiz do site](https://github.com/connect-crm-lr/connect-crm/pull/108).
- [PR #122 — Correções de usabilidade](https://github.com/connect-crm-lr/connect-crm/pull/122).
- [Manual do usuário](../manual-do-usuario.md).
- [Avaliação heurística](../avaliacao-heuristica.md).
