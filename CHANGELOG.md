# Changelog

Todas as mudanças relevantes do Connect CRM ficam registradas neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota o [Versionamento Semântico](https://semver.org/lang/pt-BR/) (SemVer): `MAIOR.MENOR.CORREÇÃO`.

- **MAIOR** muda quando há alteração incompatível com a versão anterior.
- **MENOR** muda quando entra funcionalidade nova compatível. Cada milestone fechada gera uma versão MENOR (`v0.1.0`, `v0.2.0`...).
- **CORREÇÃO** muda quando entra só correção de defeito.

Enquanto a versão começa com `0`, o sistema está em desenvolvimento. A `v1.0.0` é o MVP entregue.

## [Não lançado] 

### Adicionado
- API: dados da empresa do revendedor (nome, CNPJ, telefone, e-mail, cidade e UF) e logo em PNG ou JPEG de até 1 MB e 2000 x 2000 px, com `GET` e `PUT /empresa` e `POST`, `GET` e `DELETE /empresa/logo`, para o cabeçalho do PDF do pedido ([#161](https://github.com/connect-crm-lr/connect-crm/issues/161)).
- Front-end: tela "Empresa" no menu, com o formulário dos dados (máscaras de CNPJ e telefone) e o envio da logo com prévia, troca e remoção; a logo só é liberada depois de salvar os dados ([#161](https://github.com/connect-crm-lr/connect-crm/issues/161)).

## [1.2.0] - 2026-12-09

### Adicionado
- API: paginação no servidor em Clientes e Histórico de pedidos, com `GET /clientes/pagina` e `GET /pedidos/pagina` (este com busca por nome do cliente ou número do pedido). `GET /clientes` e `GET /pedidos` não mudam ([#151](https://github.com/connect-crm-lr/connect-crm/issues/151)).
- Front-end: Clientes e Histórico de vendas paginados, 20 por vez, com o controle "Anterior" e "Próxima"; a busca do Histórico por cliente ou número do pedido passa a ser feita pela API ([#152](https://github.com/connect-crm-lr/connect-crm/issues/152)).

### Alterado
- Clientes: a busca por nome passa a ignorar acentos, além de maiúsculas ("atelie" acha "Ateliê"), em `GET /clientes` e `GET /clientes/pagina` ([#153](https://github.com/connect-crm-lr/connect-crm/issues/153)).

## [1.1.0] - 2026-12-06

### Adicionado
- Dashboard: as vendas do mês se dividem em **Recebido** (pedidos pagos) e **A receber** (pedidos em aberto). `GET /dashboard` passa a devolver `recebidoMes` e `aReceberMes` junto com `vendasMes`, que continua sendo o total do mês sem os cancelados ([#141](https://github.com/connect-crm-lr/connect-crm/issues/141)).
- Foto do tecido enviada pelo sistema, guardada no banco (tabela `tecido_foto`, migration V4): `POST /tecidos/{id}/foto` (multipart, campo `arquivo`), `GET /tecidos/{id}/foto` (público, com cache de 1 dia) e `DELETE /tecidos/{id}/foto`. Aceita JPEG, PNG e WebP de até 2 MB, reconhecidos pelos bytes do arquivo. O tecido passa a trazer `fotoAtualizadaEm` ([#136](https://github.com/connect-crm-lr/connect-crm/issues/136)).
- Catálogo: foto do tecido enviada pelo próprio sistema (JPEG, PNG ou WebP, reduzida no navegador para 1200 px), com prévia e botão "Remover foto". O cartão mostra a foto enviada, depois a URL da foto e, por último, a estampa ([#136](https://github.com/connect-crm-lr/connect-crm/issues/136)).

## [1.0.0] - 2026-12-05

MVP entregue: o revendedor cuida de clientes, conversas, retornos, negociações, catálogo, estoque em metros e pedidos num sistema só, publicado em https://connectcrmlr.com.br.

### Adicionado
- Login com Spring Security e JWT, rotas protegidas no front e tela "Esqueci minha senha" com a mensagem padrão ([#64](https://github.com/connect-crm-lr/connect-crm/pull/64), [#69](https://github.com/connect-crm-lr/connect-crm/pull/69), [#82](https://github.com/connect-crm-lr/connect-crm/pull/82)).
- Padrão único de respostas de erro da API e CORS para o front ([#25](https://github.com/connect-crm-lr/connect-crm/pull/25)).
- Estrutura das telas do MVP e ficha do cliente ([#27](https://github.com/connect-crm-lr/connect-crm/pull/27)).
- Clientes: cadastro, busca, filtro por tag, desativação e reativação, com as telas e a ficha ligadas à API ([#65](https://github.com/connect-crm-lr/connect-crm/pull/65), [#78](https://github.com/connect-crm-lr/connect-crm/pull/78)).
- Interações e follow-ups, com as pendências de hoje, nas abas da ficha do cliente ([#66](https://github.com/connect-crm-lr/connect-crm/pull/66), [#80](https://github.com/connect-crm-lr/connect-crm/pull/80)).
- Funil de negociações: criar negociação e mover de etapa, com o quadro ligado à API ([#67](https://github.com/connect-crm-lr/connect-crm/pull/67), [#83](https://github.com/connect-crm-lr/connect-crm/pull/83)).
- Catálogo de tecidos: cadastrar, buscar, alterar, desativar e reativar, com validação da URL da foto ([#61](https://github.com/connect-crm-lr/connect-crm/pull/61), [#70](https://github.com/connect-crm-lr/connect-crm/pull/70), [#76](https://github.com/connect-crm-lr/connect-crm/pull/76)).
- Estoque em metros: consulta, estoque baixo e registro de entrada ([#62](https://github.com/connect-crm-lr/connect-crm/pull/62), [#77](https://github.com/connect-crm-lr/connect-crm/pull/77)).
- Pedidos: confirmar com baixa no estoque, marcar como pago e cancelar devolvendo a metragem; tela Novo Pedido e aba Pedidos da ficha ([#68](https://github.com/connect-crm-lr/connect-crm/pull/68), [#74](https://github.com/connect-crm-lr/connect-crm/pull/74), [#81](https://github.com/connect-crm-lr/connect-crm/pull/81)).
- Dashboard com vendas do mês, pendências, negociações por etapa e estoque baixo ([#73](https://github.com/connect-crm-lr/connect-crm/pull/73), [#84](https://github.com/connect-crm-lr/connect-crm/pull/84)).
- Histórico de vendas por período e status, com total sem cancelados e busca por cliente ou número do pedido ([#75](https://github.com/connect-crm-lr/connect-crm/pull/75), [#85](https://github.com/connect-crm-lr/connect-crm/pull/85), [#86](https://github.com/connect-crm-lr/connect-crm/pull/86)).
- Dados de demonstração no perfil `dev`, com os tricolines do revendedor ([#79](https://github.com/connect-crm-lr/connect-crm/pull/79), [#87](https://github.com/connect-crm-lr/connect-crm/pull/87)).
- Observabilidade da API: Actuator, health check (liveness) e ID por requisição nos logs ([#102](https://github.com/connect-crm-lr/connect-crm/pull/102)).
- Nova interface com a identidade de tecidos, landing page e adaptação para celular e tablet; landing na raiz do site ([#107](https://github.com/connect-crm-lr/connect-crm/pull/107), [#108](https://github.com/connect-crm-lr/connect-crm/pull/108)).
- Confirmação ao sair e menu lateral recolhível no computador ([#117](https://github.com/connect-crm-lr/connect-crm/pull/117)).
- Deploy no Render e no Neon: Dockerfile da API e `VITE_API_URL` no build do front ([#63](https://github.com/connect-crm-lr/connect-crm/pull/63)).
- Backup diário do banco de produção pelo GitHub Actions ([#110](https://github.com/connect-crm-lr/connect-crm/pull/110)).
- Docker Compose com banco, API e front ([#114](https://github.com/connect-crm-lr/connect-crm/pull/114)).
- Teste de sistema ponta a ponta com Playwright, que roda no CI a cada PR no job "Sistema (E2E)", com o sistema subido pelo Docker Compose ([#116](https://github.com/connect-crm-lr/connect-crm/pull/116), [#125](https://github.com/connect-crm-lr/connect-crm/pull/125)).
- CI também nas branches `release/**` ([#58](https://github.com/connect-crm-lr/connect-crm/pull/58)).

### Alterado
- Tela de login com fundo animado, cartão de vidro e símbolo do Connect CRM ([#89](https://github.com/connect-crm-lr/connect-crm/pull/89)).
- Estoque com a cor e o código da cor em campos separados, na API e nas telas ([#91](https://github.com/connect-crm-lr/connect-crm/pull/91), [#92](https://github.com/connect-crm-lr/connect-crm/pull/92)).
- "Esqueci minha senha" mostra um aviso fixo de que esta versão não envia e-mail e orienta a falar com o responsável pelo sistema ([#122](https://github.com/connect-crm-lr/connect-crm/pull/122)).
- Comentários do código revisados e padronizados: explicam a regra de negócio ou a decisão, sem repetir o código ([#123](https://github.com/connect-crm-lr/connect-crm/pull/123)).

### Corrigido
- Ajustes de usabilidade apontados no teste de QA ([#88](https://github.com/connect-crm-lr/connect-crm/pull/88)).
- Correções do QA da v1.0 em Clientes e no Funil ([#90](https://github.com/connect-crm-lr/connect-crm/pull/90)).
- Botão "Registrar interação" no topo da ficha do cliente ([#93](https://github.com/connect-crm-lr/connect-crm/pull/93)).
- Ficha do cliente atualizada logo depois de editar ([#106](https://github.com/connect-crm-lr/connect-crm/pull/106)).
- Rótulos dos formulários ligados aos campos, com as mensagens de erro anunciadas por leitores de tela ([#120](https://github.com/connect-crm-lr/connect-crm/pull/120)).
- "Registrar entrada" sugere as cores já cadastradas do tecido e pede confirmação antes de criar uma cor nova, para não dividir o saldo por erro de digitação ([#122](https://github.com/connect-crm-lr/connect-crm/pull/122)).
- Landing com o título e o botão "Acessar o sistema" visíveis sem rolar a página ([#122](https://github.com/connect-crm-lr/connect-crm/pull/122)).

### Segurança
- Senhas com BCrypt e acesso à API só com token JWT ([#64](https://github.com/connect-crm-lr/connect-crm/pull/64)).
- Usuário da aplicação no banco com privilégio mínimo, separado do dono das tabelas ([#103](https://github.com/connect-crm-lr/connect-crm/pull/103)).
- Actuator restrito: sem login, só o status de saúde ([#102](https://github.com/connect-crm-lr/connect-crm/pull/102)).
- Backup de produção criptografado (AES-256) antes de ser guardado, porque o repositório é público ([#110](https://github.com/connect-crm-lr/connect-crm/pull/110)).

### Documentação
- Padrões de projeto usados no código, registrados no `AGENTS.md` ([#57](https://github.com/connect-crm-lr/connect-crm/pull/57)).
- Processo de release da v1.0.0 ([#58](https://github.com/connect-crm-lr/connect-crm/pull/58)).
- Plano de testes ligado aos requisitos, relatório de execução dos 101 casos e registro do teste de aceitação com o usuário ([#60](https://github.com/connect-crm-lr/connect-crm/pull/60), [#104](https://github.com/connect-crm-lr/connect-crm/pull/104), [#105](https://github.com/connect-crm-lr/connect-crm/pull/105)).
- Avaliação heurística (Nielsen) das telas, com os problemas por gravidade e os ajustes priorizados ([#124](https://github.com/connect-crm-lr/connect-crm/pull/124)).
- Guia de deploy, com o domínio próprio e o cron de 24 horas ([#63](https://github.com/connect-crm-lr/connect-crm/pull/63), [#109](https://github.com/connect-crm-lr/connect-crm/pull/109)).
- Documento de arquitetura e infraestrutura ([#111](https://github.com/connect-crm-lr/connect-crm/pull/111), [#118](https://github.com/connect-crm-lr/connect-crm/pull/118)).
- Manual do usuário ([#113](https://github.com/connect-crm-lr/connect-crm/pull/113)).
- Guia "Como comentar o código" no `CONTRIBUTING.md` ([#123](https://github.com/connect-crm-lr/connect-crm/pull/123)).
- README final e arquitetura atualizada ([#119](https://github.com/connect-crm-lr/connect-crm/pull/119)).

## [0.1.0] - 2026-11-03

Base do repositório: ambiente igual para toda a equipe, esqueletos do back-end e do front-end e padrões de trabalho.

### Adicionado
- Estrutura do monorepo e template de pull request ([#1](https://github.com/connect-crm-lr/connect-crm/pull/1)).
- PostgreSQL 17 no Docker Compose, com credenciais no `database/.env` ([#4](https://github.com/connect-crm-lr/connect-crm/pull/4)).
- Esqueleto do back-end com Spring Boot 4.1 e Java 21 ([#7](https://github.com/connect-crm-lr/connect-crm/pull/7)).
- Migrations Flyway V1 (12 tabelas) e V2 (usuário inicial e tags de exemplo) ([#9](https://github.com/connect-crm-lr/connect-crm/pull/9)).
- Front-end em React + Vite com layout e telas com dados mockados ([#10](https://github.com/connect-crm-lr/connect-crm/pull/10)).
- CI no GitHub Actions: build e testes do back-end com PostgreSQL, lint e build do front-end ([#13](https://github.com/connect-crm-lr/connect-crm/pull/13)).
- `CONTRIBUTING.md` com os padrões de Git, commits, labels e PR ([#18](https://github.com/connect-crm-lr/connect-crm/pull/18)).
- `AGENTS.md`, roadmap e revisão da modelagem do banco ([#19](https://github.com/connect-crm-lr/connect-crm/pull/19)).
- Dados de teste no perfil `dev`, que nunca vão para produção ([#20](https://github.com/connect-crm-lr/connect-crm/pull/20)).
- API de Tags: listar, criar reaproveitando a tag existente e excluir informando o uso ([#26](https://github.com/connect-crm-lr/connect-crm/pull/26)).
- Scripts de backup e restauração do banco para Linux/WSL e PowerShell ([#28](https://github.com/connect-crm-lr/connect-crm/pull/28)).
- `README.md`, `CHANGELOG.md` e `.gitattributes` da raiz.

[Não lançado]: https://github.com/connect-crm-lr/connect-crm/compare/v1.2.0...develop
[1.2.0]: https://github.com/connect-crm-lr/connect-crm/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/connect-crm-lr/connect-crm/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/connect-crm-lr/connect-crm/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/connect-crm-lr/connect-crm/releases/tag/v0.1.0
