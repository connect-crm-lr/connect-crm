# Avaliação heurística das telas do Connect CRM

Issue #34 · RNF-001 · versão avaliada: branch `develop`. As telas foram avaliadas no commit `d81cc4e` (03/12/2026) e as mudanças do #117 (confirmação ao sair e menu lateral recolhível) no commit `df87db0`, que já inclui o merge `f30d37a` do #117. Esse merge mexe só em `Sidebar`, `CaixaConfirmacao` e `responsivo.css`, então as demais telas não mudam.

## 1. Escopo e método

Foram avaliadas todas as telas do front: landing, login, recuperar senha, Dashboard, Clientes (com a ficha e os modais), Funil, Catálogo, Estoque, Novo Pedido e Histórico de Vendas. Depois foram avaliadas também as duas mudanças do #117: o menu lateral recolhível no computador e a confirmação ao clicar em Sair. Cada tela foi analisada com as 10 heurísticas de usabilidade de Jakob Nielsen, e cada problema recebeu uma gravidade de 0 a 4.

- **Ambiente:** banco, API e front descartáveis, só com os dados de demonstração do projeto (perfil `dev`: clientes, tecidos, estoque, pedidos e negociações fictícios). Nada foi criado, editado ou excluído: as telas foram só observadas. Os envios de formulário vazio serviram apenas para ver a validação, e o login com senha errada para ver a mensagem de erro.
- **Ferramentas:** navegador Chromium com o Playwright em 1440 × 900 px para os prints e as medições (contraste do texto, tamanho dos alvos, altura da rolagem), e o WebKit do Playwright para a checagem de responsividade (seção 7).
- **Limites:** a avaliação foi feita por **uma** pessoa; o método recomenda de três a cinco avaliadores, porque cada um acha problemas diferentes. Não houve teste com usuários. O resultado é uma lista de hipóteses de melhoria, não uma medida de satisfação (esta está no teste de aceitação, `docs/teste-aceitacao.md`).

### As 10 heurísticas

| # | Heurística |
|---|---|
| H1 | Visibilidade do estado do sistema |
| H2 | Correspondência entre o sistema e o mundo real |
| H3 | Controle e liberdade do usuário |
| H4 | Consistência e padrões |
| H5 | Prevenção de erros |
| H6 | Reconhecimento em vez de memorização |
| H7 | Flexibilidade e eficiência de uso |
| H8 | Design estético e minimalista |
| H9 | Ajudar o usuário a reconhecer, diagnosticar e corrigir erros |
| H10 | Ajuda e documentação |

### Escala de gravidade

| Nota | Significado |
|---|---|
| 0 | Não é um problema de usabilidade |
| 1 | Cosmético: corrigir só se sobrar tempo |
| 2 | Menor: baixa prioridade |
| 3 | Maior: importante corrigir, prioridade alta |
| 4 | Catastrófico: corrigir antes de usar o sistema |

## 2. Resumo por gravidade

Foram encontrados **32 problemas**. Nenhum é catastrófico (nota 4) e nenhum impede o uso do sistema nas tarefas principais.

| Gravidade | Qtd. | Problemas |
|---|---|---|
| 4 · catastrófico | 0 | — |
| 3 · maior | 4 | L1, R1, K1, E1 |
| 2 · menor | 13 | G1, G2, D1, D2, C1, C2, F1, F3, N1, N3, H1, T1, T2 |
| 1 · cosmético | 15 | G3, D3, C3, F2, K2, E2, E3, N2, H2, H3, H4, M1, M2, S2, W1 |
| 0 · não é problema | 0 | — |
| **Total** | **32** | |

Distribuição por heurística: H1 (1), H2 (3), H3 (2), H4 (3), H5 (3), H6 (4), H7 (8), H8 (5), H9 (2), H10 (1).

## 3. Lista de ajustes priorizada

A ordem considera primeiro a gravidade e, dentro dela, o risco de dado errado ou de a pessoa não conseguir seguir.

| Ordem | ID | Ajuste | Gravidade | Esforço estimado |
|---|---|---|---|---|
| 1 | E1 | Sugerir as cores existentes e avisar quando uma cor nova for criada | 3 | médio |
| 2 | L1 | Mostrar título e botões da landing sem depender da rolagem | 3 | baixo |
| 3 | R1 | Corrigir o texto da recuperação de senha enquanto não há envio de e-mail | 3 | baixo |
| 4 | K1 | Enviar foto do aparelho no Catálogo (upload) | 3 | alto |
| 5 | T2 | Permitir desfazer "Marcar como pago" | 2 | médio |
| 6 | D1 | "Desfazer" depois de concluir uma pendência | 2 | baixo |
| 7 | F1 | "Desfazer" depois de arrastar um card | 2 | baixo |
| 8 | N3 | Avisar quando a metragem passar do saldo, ao digitar | 2 | baixo |
| 9 | G2 | Devolver o foco ao campo depois de um login que falhou | 2 | baixo |
| 10 | H1 | Explicar a busca exata por número no Histórico | 2 | baixo |
| 11 | C2 | Separar a exclusão de tags do filtro | 2 | médio |
| 12 | D2 | Ligar as pendências do Dashboard à ficha do cliente | 2 | baixo |
| 13 | C1 | Buscar por telefone e cidade e ordenar a lista de Clientes | 2 | médio |
| 14 | F3 | Busca no seletor de cliente (Funil e Novo Pedido: F3 e N1) | 2 | médio |
| 15 | G1 | Escurecer o texto de exemplo dos campos | 2 | baixo |
| 16 | T1 | Item "Ajuda" no menu e ação nos estados vazios | 2 | baixo |

Os problemas de gravidade 1 (G3, D3, C3, F2, K2, E2, E3, N2, H2, H3, H4, M1, M2, S2 e W1) podem entrar numa rodada de acabamento. O esforço é uma estimativa de ordem de grandeza, não um compromisso.

## 4. Pontos fortes do sistema (gerais)

- Textos em português do Brasil e termos do domínio (tecido, metragem, cor, código, follow-up, funil, pedido em aberto) em todo o sistema.
- † Mensagens de erro da API são claras e dizem o que fazer: "Estoque insuficiente: ... tem 38 m", "Resolva antes: 1 pedido em aberto (marque como pago ou cancele)...", "... já está cadastrada com o código 01. Confira o código.".
- Confirmações dentro do sistema, com o texto da consequência e foco inicial em "Cancelar" († também Esc, clique fora e teclado); no celular viram folha de baixo.
- Campos de 16 px no celular e no tablet, sem rolagem horizontal da página (menos o quadro do Funil, de propósito); † alvos de toque de 44 px e nada que dependa do passar do mouse.
- Contraste: na varredura de texto das telas do sistema só dois casos ficaram abaixo de 4,5:1 (G1 e H3); o restante passou.
- Telas em tabela viram cartões no celular, e o menu vira uma gaveta com botão ☰.

## 5. Avaliação por tela

Cada tela traz os pontos fortes observados e a tabela de problemas. Os prints ficam em `docs/img/avaliacao-heuristica/`.

### Landing

**Pontos fortes:**

- Linguagem do negócio ("o CRM de quem vende tecido", "clientes, negociações, estoque em metros e pedidos"), sem jargão de tecnologia.
- A metáfora da costura une a marca à rolagem e respeita "reduzir movimento" (a logo já aparece costurada e nada se move).
- Chamadas claras ("Acessar o sistema", "Entrar") no menu, no topo e no fim; seções com telas ilustrativas do Funil e do Estoque.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| L1 | H7 · Flexibilidade e eficiência de uso | 3 | O conteúdo principal só aparece depois de rolar cerca de 2.700 px: o topo tem 3.600 px de altura, o título, o subtítulo e os botões ficam ocultos até a "costura" terminar e a única pista é o texto "Role para costurar". Quem não rola vê só o menu e um triângulo quase apagado, sem saber o que o sistema faz. | Mostrar o título, o subtítulo e o botão "Acessar o sistema" já no primeiro quadro e deixar a animação só como enfeite (ou encurtar bastante o trajeto da costura). | [landing-topo.png](img/avaliacao-heuristica/landing-topo.png) |

![Landing no primeiro quadro: só o menu, o triângulo apagado e "Role para costurar".](img/avaliacao-heuristica/landing-topo.png)

*Landing no primeiro quadro: só o menu, o triângulo apagado e "Role para costurar".*

### Login

**Pontos fortes:**

- Formulário curto, com rótulos visíveis, botão de mostrar a senha e "Esqueci minha senha" no lugar esperado.
- A mensagem de erro é genérica de propósito (não revela qual campo errou) e usa role="alert" para leitores de tela.
- O painel do mostruário reforça a identidade sem atrapalhar o preenchimento.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| G1 | H8 · Design estético e minimalista | 2 | Os textos de exemplo dos campos ("seu@email.com", "Sua senha") têm contraste de 3,23:1 sobre o campo claro, abaixo dos 4,5:1 recomendados para texto pequeno. | Escurecer o texto de exemplo (por exemplo, usar o tom de texto suave) até passar de 4,5:1. | [login-placeholders.png](img/avaliacao-heuristica/login-placeholders.png) |
| G2 | H9 · Ajudar o usuário a reconhecer, diagnosticar e corrigir erros | 2 | Depois de uma senha errada o foco vai para o corpo da página (o botão fica desabilitado enquanto envia e perde o foco). Quem usa teclado ou leitor de tela precisa procurar o campo de novo. | Devolver o foco ao campo de e-mail (ou à mensagem de erro) quando o login falhar. | [login-erro.png](img/avaliacao-heuristica/login-erro.png) |
| G3 | H9 · Ajudar o usuário a reconhecer, diagnosticar e corrigir erros | 1 | A mensagem de erro ("E-mail ou senha inválidos") aparece num quadro vinho translúcido com borda tracejada, discreto sobre o fundo índigo; chama menos atenção do que os outros erros do sistema. | Aumentar o contraste do quadro e acrescentar um ícone de alerta. | [login-erro.png](img/avaliacao-heuristica/login-erro.png) |

![Login com os campos vazios: os textos de exemplo têm pouco contraste.](img/avaliacao-heuristica/login-placeholders.png)

*Login com os campos vazios: os textos de exemplo têm pouco contraste.*

![Login depois de uma senha errada.](img/avaliacao-heuristica/login-erro.png)

*Login depois de uma senha errada.*

### Recuperar senha

**Pontos fortes:**

- Tela mínima, com um campo, validação abaixo do campo ("Informe um e-mail válido") e volta ao login.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| R1 | H2 · Correspondência entre o sistema e o mundo real | 3 | A tela responde "Se o e-mail estiver cadastrado, enviaremos o link", mas nesta versão não há envio de e-mail (decisão do plano B do RF-002). Quem espera o e-mail fica sem retorno e sem saber o que fazer. | Trocar o texto por um aviso honesto (por exemplo, orientar a falar com o suporte) enquanto o envio não existir, ou implementar o envio. | [recuperar-senha.png](img/avaliacao-heuristica/recuperar-senha.png) |

![Recuperar senha depois de enviar.](img/avaliacao-heuristica/recuperar-senha.png)

*Recuperar senha depois de enviar.*

### Dashboard

**Pontos fortes:**

- A faixa de quatro números (vendas do mês, pedidos, pendências e estoque baixo) resume o dia em uma olhada.
- "Atrasado" aparece em texto e em cor, não só pela cor; as barras por etapa e o estoque baixo mostram proporção sem precisar de legenda.
- Cada pendência mostra o cliente, a ação combinada e a data prevista, com o botão "Concluir" na mesma linha.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| D1 | H3 · Controle e liberdade do usuário | 2 | O botão "Concluir" conclui a pendência com um clique, sem confirmação e sem desfazer. Um clique errado tira o follow-up da lista e não há como voltar pela tela. | Mostrar um aviso temporário com "Desfazer" depois de concluir (ou pedir confirmação). | [dashboard.png](img/avaliacao-heuristica/dashboard.png) |
| D2 | H7 · Flexibilidade e eficiência de uso | 2 | As pendências não têm ligação com a ficha do cliente: para agir sobre o follow-up o usuário precisa sair do painel, abrir Clientes, buscar o nome e abrir a ficha. | Tornar o nome do cliente um link para a ficha (aba Follow-ups). | [dashboard.png](img/avaliacao-heuristica/dashboard.png) |
| D3 | H7 · Flexibilidade e eficiência de uso | 1 | Os números da faixa, as linhas de estoque baixo e as barras de negociações não são clicáveis; cada uma poderia levar à tela correspondente. | Transformar os cartões em atalhos para Histórico, Estoque e Funil. | [dashboard.png](img/avaliacao-heuristica/dashboard.png) |

![Dashboard.](img/avaliacao-heuristica/dashboard.png)

*Dashboard.*

### Clientes

**Pontos fortes:**

- Tabela legível, com situação ("Pedido em aberto", "Inativo") em texto, busca e filtros por tag e por situação.
- Cada tela de cadastro valida abaixo do campo, com mensagens como "Informe o DDD e o número (ex.: (62) 99999-8888)".
- † A ficha atualiza na hora depois de editar; desativar explica a consequência ("Ele some das listagens...") e as recusas da API dizem o que resolver.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| C1 | H7 · Flexibilidade e eficiência de uso | 2 | A busca da lista é só por nome ("Buscar por nome...") e a tabela não tem ordenação. Com muitos clientes, não dá para achar por telefone, cidade ou e-mail nem ordenar por situação. | Aceitar telefone e cidade na busca e permitir ordenar as colunas. | [clientes.png](img/avaliacao-heuristica/clientes.png) |
| C2 | H5 · Prevenção de erros | 2 | O "×" de cada tag, dentro da barra de filtros, exclui a tag de todos os clientes. Uma ação destrutiva fica ao lado do chip que apenas filtra (26×28 px no computador). A confirmação com a contagem de clientes reduz o risco, mas o gesto continua ambíguo. | Tirar a exclusão da barra de filtros (gerenciar tags em um lugar próprio) ou usar um ícone e uma cor que deixem claro que exclui. | [clientes.png](img/avaliacao-heuristica/clientes.png) |

![Lista de Clientes, com os filtros por tag e o "×" de cada tag.](img/avaliacao-heuristica/clientes.png)

*Lista de Clientes, com os filtros por tag e o "×" de cada tag.*

### Ficha do cliente

**Pontos fortes:** † a ficha atualiza na hora depois de editar; as abas (Dados, Interações, Follow-ups, Pedidos) agrupam o histórico do cliente; os botões de registrar interação, editar, desativar e WhatsApp ficam visíveis sem passar o mouse.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| C3 | H8 · Design estético e minimalista | 1 | No computador e no tablet, o botão de fechar (×) fica sobre o canto do quadro "Este cliente tem 1 pedido em aberto". O texto não é coberto, mas os dois elementos se encostam. (Medido no WebKit; o CSS é o mesmo no Chrome, onde não foi medido em 768 e 1440 px.) | Reservar espaço à direita do quadro de aviso ou posicionar o × fora dele, como já foi feito no celular. | [webkit-ficha-1440.png](img/avaliacao-heuristica/webkit-ficha-1440.png) |

![Ficha do cliente (WebKit, 1440 px): o × fica sobre o canto do aviso.](img/avaliacao-heuristica/webkit-ficha-1440.png)

*Ficha do cliente (WebKit, 1440 px): o × fica sobre o canto do aviso.*

### Funil

**Pontos fortes:**

- Cinco colunas com cor, contagem e borda superior na cor da etapa; a pergunta "Criar pedido para este cliente?" ao fechar economiza uma tela.
- Alternativa ao arrastar (seletor) sempre visível, com a caixa de confirmação do próprio sistema, que abre com o foco em "Cancelar"; † Esc fecha e Tab fica dentro da caixa.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| F1 | H4 · Consistência e padrões | 2 | A mesma ação tem dois comportamentos: mudar a etapa pelo seletor pede confirmação, mas arrastar o card move direto, sem pergunta e sem desfazer (decisão registrada). Um arrasto sem querer muda a etapa e, em Fechada ou Perdida, grava a data de fechamento. | Manter o arrastar direto, mas mostrar um aviso com "Desfazer" por alguns segundos depois de mover. | [funil.png](img/avaliacao-heuristica/funil.png) |
| F2 | H8 · Design estético e minimalista | 1 | Todo card repete o seletor "Etapa" (12 seletores na tela de demonstração), o que polui a leitura no computador, onde o arrastar já resolve. | Mostrar o seletor só em telas de toque ou quando o card estiver em foco. | [funil.png](img/avaliacao-heuristica/funil.png) |
| F3 | H7 · Flexibilidade e eficiência de uso | 2 | "Nova negociação" escolhe o cliente num seletor simples, sem busca. Com poucos clientes funciona (8 na demonstração), mas não escala para uma carteira real. | Trocar por um campo com busca (autocompletar) pelo nome do cliente. | — |

![Funil de negociações.](img/avaliacao-heuristica/funil.png)

*Funil de negociações.*

![Caixa de confirmação do Funil.](img/avaliacao-heuristica/confirmacao-funil.png)

*Caixa de confirmação do Funil.*

### Catálogo

**Pontos fortes:**

- Quando não há foto, o card mostra uma amostra de trama em cor, que se reconhece à primeira vista.
- Preço por metro em destaque, ações visíveis sem passar o mouse e confirmação ao desativar.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| K1 | H2 · Correspondência entre o sistema e o mundo real | 3 | A foto do tecido só entra por URL ("URL da foto (opcional)"). O revendedor tem a foto no celular, não um endereço na internet; na demonstração, os 7 tecidos aparecem "sem foto". É um limite de escopo conhecido (ALT-01). | Permitir enviar a foto do aparelho (upload) na próxima versão. | [modal-novo-tecido.png](img/avaliacao-heuristica/modal-novo-tecido.png) |
| K2 | H6 · Reconhecimento em vez de memorização | 1 | O card do tecido não mostra o saldo em estoque; para saber se há tecido para vender é preciso abrir a tela Estoque. | Mostrar o saldo total (ou o selo "baixo") no card. | [catalogo.png](img/avaliacao-heuristica/catalogo.png) |

![Catálogo com amostras de trama.](img/avaliacao-heuristica/catalogo.png)

*Catálogo com amostras de trama.*

![Modal "Novo Tecido": a foto só entra por URL.](img/avaliacao-heuristica/modal-novo-tecido.png)

*Modal "Novo Tecido": a foto só entra por URL.*

### Estoque

**Pontos fortes:**

- Barra de nível e selo "baixo" tornam o risco de falta visível sem ler números; o código vazio aparece como "—".
- A busca aceita nome, cor ou código, e o aviso após a entrada traz o saldo ("Entrada registrada: ... Saldo atual: ...").

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| E1 | H5 · Prevenção de erros | 3 | No modal "Registrar entrada", a cor é texto livre, sem sugestões das cores já cadastradas para o tecido. Pela regra do sistema (a linha de estoque é criada quando a combinação tecido + cor ainda não existe), digitar "Floral azl" no lugar de "Floral azul" criaria uma nova linha e dividiria o saldo em duas, sem nenhum aviso. Isso não foi gravado para testar: a conclusão vem da ausência de sugestões no campo e da regra de negócio. | Sugerir as cores existentes do tecido escolhido (lista com autocompletar) e avisar "será criada uma nova cor" quando o texto não existir. | [modal-entrada-validacao.png](img/avaliacao-heuristica/modal-entrada-validacao.png) |
| E2 | H4 · Consistência e padrões | 1 | No modal "Registrar entrada" só "Cor" tem asterisco, mas Tecido e Metragem também são obrigatórios (as mensagens de erro mostram isso). A marcação de campo obrigatório é inconsistente. | Marcar com * todos os campos obrigatórios (Tecido, Cor e Metragem). | [modal-entrada-validacao.png](img/avaliacao-heuristica/modal-entrada-validacao.png) |
| E3 | H7 · Flexibilidade e eficiência de uso | 1 | A tabela não tem ordenação (por exemplo, por metragem para ver o menor saldo primeiro). A busca por nome, cor ou código ajuda, mas só filtra. | Permitir ordenar por metragem e por tecido. | — |

![Modal "Registrar entrada" com os campos vazios: só "Cor" tem asterisco.](img/avaliacao-heuristica/modal-entrada-validacao.png)

*Modal "Registrar entrada" com os campos vazios: só "Cor" tem asterisco.*

### Novo Pedido

**Pontos fortes:**

- Três passos numerados e um Resumo fixo com o total sempre à vista (no celular, uma barra fixa no rodapé).
- O seletor já mostra o saldo de cada tecido ("... 120 m em estoque") e cada item mostra preço por metro e subtotal.
- Validação abaixo dos campos ("Selecione o cliente", "O pedido precisa de pelo menos um item").

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| N1 | H7 · Flexibilidade e eficiência de uso | 2 | O cliente é escolhido num seletor simples, sem busca (mesmo problema do Funil), e a lista de tecidos tem 19 linhas na demonstração. | Usar campos com busca para cliente e para tecido e cor. | [novo-pedido-validacao.png](img/avaliacao-heuristica/novo-pedido-validacao.png) |
| N2 | H2 · Correspondência entre o sistema e o mundo real | 1 | O Resumo mostra "Itens 0" (contagem de linhas), e não a metragem total, que é a unidade de venda do revendedor (decisão pendente). | Mostrar a metragem total no Resumo. | [novo-pedido-validacao.png](img/avaliacao-heuristica/novo-pedido-validacao.png) |
| N3 | H5 · Prevenção de erros | 2 | O seletor mostra o saldo de cada tecido, mas o campo de metragem aceita qualquer valor; o erro "Estoque insuficiente" só aparece depois de enviar o pedido. | Avisar ao digitar quando a metragem passar do saldo da linha escolhida. | — |

![Novo Pedido com a validação inline.](img/avaliacao-heuristica/novo-pedido-validacao.png)

*Novo Pedido com a validação inline.*

### Histórico de Vendas

**Pontos fortes:**

- A legenda "Pedidos cancelados não entram no total. O total ignora a busca." evita um erro de leitura comum.
- Estado vazio claro ("Nenhum pedido encontrado para a busca."), selos de status em texto e cor e cancelado riscado com selo.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| H1 | H6 · Reconhecimento em vez de memorização | 2 | A busca por número do pedido é exata (digitar "1" não encontra #P-0001 nem #P-0014) e o texto de exemplo ("N do pedido") não explica isso nem usa "Nº". Quem digita parte do número vê "Nenhum pedido encontrado". | Escrever no campo "número completo, ex.: 14 ou #P-0014" e usar "Nº". | [historico-sem-resultado.png](img/avaliacao-heuristica/historico-sem-resultado.png) |
| H2 | H1 · Visibilidade do estado do sistema | 1 | O período padrão é do dia 1 do mês até hoje (01/12 a 03/12). Pedidos mais antigos não aparecem e o Total do período muda quando o mês vira, sem nenhum aviso além dos campos de data. | Mostrar o período em texto junto ao total ("de 01/12/2026 a 03/12/2026") e oferecer atalhos (mês, 3 meses, ano). | [historico.png](img/avaliacao-heuristica/historico.png) |
| H3 | H8 · Design estético e minimalista | 1 | O valor do pedido cancelado fica riscado em cinza claro com 3,49:1 de contraste, abaixo de 4,5:1. A intenção é apagar o valor, mas ele continua importante para a leitura. | Escurecer um pouco o cinza do valor cancelado, mantendo o risco e o selo "Cancelado". | [historico.png](img/avaliacao-heuristica/historico.png) |
| H4 | H7 · Flexibilidade e eficiência de uso | 1 | A lista não tem ordenação nem paginação; com muitos pedidos no período, tudo aparece numa rolagem só. | Paginar ou carregar por partes e permitir ordenar por data e por total. | — |

![Histórico de Vendas.](img/avaliacao-heuristica/historico.png)

*Histórico de Vendas.*

![Histórico sem resultado para a busca.](img/avaliacao-heuristica/historico-sem-resultado.png)

*Histórico sem resultado para a busca.*

### Menu lateral e Sair (#117)

**Pontos fortes:**

- "Sair" pede confirmação com texto claro ("Sair do sistema? Você vai precisar entrar de novo para continuar.") e o foco abre em "Cancelar". Conferido: Cancelar, Esc, clique fora e Enter no foco inicial mantêm a sessão (a tela e a sessão continuam como estavam); confirmar leva ao login, limpa a sessão e a rota protegida volta a pedir o login.
- O menu recolhe de 240 para 72 px e o conteúdo ganha largura (de 1.200 para 1.368 px). A escolha é lembrada ao recarregar a página e ao entrar de novo.
- O botão de recolher tem aria-expanded, aria-controls e um rótulo que muda ("Recolher menu" e "Expandir menu"); o foco continua nele depois de alternar e, pelo teclado, tem contorno de 2 px. O contraste do botão é de 8,74:1 e o dos itens, de 10,83:1.
- Recolhido, cada ícone mantém aria-label e title, e a barra vinho do item ativo continua. O botão de recolher só existe a partir de 1024 px: em 768 px o menu já é só de ícones e no celular é a gaveta.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| M1 | H6 · Reconhecimento em vez de memorização | 1 | Com o menu recolhido, os sete itens ficam só com ícones e o nome depende do atributo title do navegador, que aparece depois de cerca de um segundo com o mouse e não aparece no toque. Quem ainda não decorou os ícones precisa expandir o menu de novo. (Para teclado e leitor de tela o aria-label resolve.) | Mostrar um rótulo curto ao lado do ícone ao passar o mouse ou ao receber o foco (uma dica própria, não a do navegador). | [menu-recolhido.png](img/avaliacao-heuristica/menu-recolhido.png) |
| M2 | H6 · Reconhecimento em vez de memorização | 1 | O botão de recolher ou expandir fica no rodapé do menu, colado ao Sair. Com o menu recolhido os dois viram ícones sem texto, um embaixo do outro (um ícone de painel e um de saída), fáceis de confundir. O Sair tem confirmação, o que reduz o risco de um clique errado. | Afastar os dois botões ou levar o de recolher para junto da marca, no topo do menu. | [menu-recolhido.png](img/avaliacao-heuristica/menu-recolhido.png) |
| S2 | H4 · Consistência e padrões | 1 | Na caixa "Sair do sistema?" os botões medem 42 px de altura no celular (390 px), enquanto nas outras caixas de confirmação medem 44 px. Provavelmente porque a caixa é aberta pelo menu, que fica fora da área que recebe as regras de toque da tela; é um alvo de toque abaixo de 44 px. | Aplicar as mesmas regras de toque à caixa aberta pelo menu (altura mínima de 44 px). | [sair-celular.png](img/avaliacao-heuristica/sair-celular.png) |

![Dashboard com o menu recolhido (72 px), no computador.](img/avaliacao-heuristica/menu-recolhido.png)

*Dashboard com o menu recolhido (72 px), no computador.*

![Caixa "Sair do sistema?" com o menu recolhido.](img/avaliacao-heuristica/sair-confirmacao.png)

*Caixa "Sair do sistema?" com o menu recolhido.*

![Caixa "Sair do sistema?" no celular (390 px).](img/avaliacao-heuristica/sair-celular.png)

*Caixa "Sair do sistema?" no celular (390 px).*

### Todas as telas

**Pontos fortes:** ver a seção 4.

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| T1 | H10 · Ajuda e documentação | 2 | Não há ajuda dentro do sistema: nenhum link para o manual do usuário, nenhum texto de apoio nas telas e os estados vazios (por exemplo, "Nenhum cliente encontrado") não oferecem o próximo passo. | Colocar um item "Ajuda" no menu levando ao manual e acrescentar um botão de ação nos estados vazios. | — |
| T2 | H3 · Controle e liberdade do usuário | 2 | Nenhuma ação tem "desfazer". Em especial, "Marcar como pago" parece irreversível: na aba Pedidos da ficha, um pedido pago só oferece "Cancelar pedido", e não há como voltá-lo para "em aberto", apesar da confirmação. | Permitir voltar um pedido pago para "em aberto" por um curto período ou com justificativa registrada. | — |

### Landing e Mostruário (WebKit)

**Observação técnica** vinda da checagem no WebKit (seção 7).

| ID | Heurística | Gravidade | Problema | Sugestão | Print |
|---|---|---|---|---|---|
| W1 | H8 · Design estético e minimalista | 1 | No WebKit aparece, sem efeito visível, o erro de console "ResizeObserver loop completed with undelivered notifications" (1 a 2 vezes por página). Não afeta o uso, mas polui o console. | Adiar o redesenho do canvas com requestAnimationFrame dentro do ResizeObserver. | — |

## 6. Observações de método

- Só entraram aqui problemas **observados** nas telas ou medidos (contraste e tamanhos); nada foi suposto por leitura de requisito. Onde um fluxo exigiria gravar dados (por exemplo, o aviso depois de criar um pedido), a avaliação ficou de fora e isso está na seção 8.
- Os achados M1, M2 e S2 (#117) foram medidos no Chromium em 390, 768, 1024 e 1440 px; o WebKit não foi repetido para o #117.
- Os pontos fortes marcados com † foram observados nas rodadas de teste anteriores do projeto (com dados de teste e gravação em ambiente descartável), e não nesta avaliação, que foi só de leitura.
- Os pontos "conhecidos" (K1 e R1, por exemplo) já eram decisões de escopo da equipe; aparecem aqui porque o objetivo da avaliação é medir o efeito delas para o usuário.

## 7. Responsividade no WebKit (motor do Safari)

> **Aviso:** o WebKit do Playwright usa o mesmo motor de renderização do Safari, mas **não é um iPhone real**. Faltam a barra de endereço e a área segura do Safari, o teclado do iOS, a rolagem com inércia, as regras de memória do sistema e os leitores de tela do aparelho. O resultado abaixo diz que o layout se comporta no motor do Safari; só um teste num iPhone de verdade fecha a questão.

**Como foi feito:** WebKit do Playwright (UA `AppleWebKit/605.1.15`), um navegador de cada vez, só leitura. Largura de 390 px com o dispositivo "iPhone 13" do Playwright (390 × 664 px, densidade 3, toque), 768 × 1024 px (tablet) e 1440 × 900 px (computador). Passagem por landing, login, Dashboard, Clientes com a ficha, Funil, Catálogo, Estoque, Novo Pedido e Histórico, mais o menu, dois modais e a caixa de confirmação (aberta e cancelada). Em cada tela foram medidos: rolagem horizontal da página, elementos cortados fora da janela, botões e campos que se sobrepõem e o tamanho da fonte dos campos.

| Item | 390 px (iPhone 13) | 768 px | 1440 px |
|---|---|---|---|
| Rolagem horizontal da página | Nenhuma (390/390) em todas as telas | Nenhuma (768/768) | Nenhuma (1440/1440) |
| Elementos cortados ou sobrepostos | Nenhum nas 7 telas, no login e na landing | Nenhum, exceto a ficha (C3) | Nenhum, exceto a ficha (C3) |
| Menu | Barra fixa de 56 px com ☰ (continua no topo ao rolar); gaveta de 260 px abre, bloqueia a rolagem do fundo e fecha com Esc | 72 px, só ícones | 240 px, com textos |
| Tabelas | Clientes em cartões; Estoque e Histórico em cartões (grade) | Tabelas completas (Clientes sem a coluna Cidade) | Tabelas completas |
| Funil | Colunas de 304 px; o quadro rola e **encaixa** (colunas em x = 16, 335, ...) | Colunas de 240 px, com encaixe | 5 colunas de 213 px inteiras, sem rolagem |
| Novo Pedido | Barra fixa no rodapé (base em 664/664) | Resumo abaixo dos passos | Resumo fixo (sticky) à direita |
| Modais | Folha de baixo (390 × 598 px, colada no rodapé); Cancelar e Salvar de 44 px visíveis; os 3 erros do modal "Registrar entrada" aparecem sem rolar | Caixa central de 560 px | Caixa central de 560 px |
| Caixa de confirmação | Folha de baixo; Cancelar 160 × 44 e Confirmar 170 × 44; foco inicial em "Cancelar" | Caixa central de 440 px; botões de 44 px | Caixa central; botões de 42 px |
| Fonte dos campos | 16 px ou mais (nenhum campo menor) | 16 px ou mais | 12 seletores do Funil com 13 px (só no computador, de propósito) |
| Landing | Título e botões aparecem depois da costura e ficam dentro da tela (112–278 px e 102–288 px de 390) | Idem | Idem |
| Login | Faixa do tecido de 150 px no topo; botão "Entrar" termina em y = 588 de 664, sem rolar | Faixa de 150 px | Painel do tecido de 770 × 900 px à esquerda |

**Sobre o #117:** o menu recolhível (72 px, só ícones, no computador) e a confirmação ao Sair entraram na develop depois desta checagem; a tabela acima descreve o menu aberto (240 px), que continua sendo o padrão. O #117 não foi repetido no WebKit.

**O que ficou de fora do "limpo":** (1) **C3**: na ficha do cliente em 768 e 1440 px, o botão de fechar (×) encosta no canto do quadro "Pedido em aberto" (o texto não é coberto); (2) **W1**: o console do WebKit registra, sem efeito visível, "ResizeObserver loop completed with undelivered notifications" (2 vezes em 390 px, 1 em 768 e 1 em 1440). Nada ficou cortado ou fora do lugar no motor do Safari.

![Menu em gaveta no WebKit, 390 px](img/avaliacao-heuristica/webkit-390-menu-gaveta.png)

*Menu em gaveta (WebKit, perfil iPhone 13).*

![Clientes em cartões no WebKit, 390 px](img/avaliacao-heuristica/webkit-390-clientes.png)

*Clientes em cartões (WebKit, 390 px).*

![Caixa de confirmação como folha de baixo no WebKit, 390 px](img/avaliacao-heuristica/webkit-390-confirmacao.png)

*Caixa de confirmação como folha de baixo (WebKit, 390 px).*

![Funil em 768 px no WebKit](img/avaliacao-heuristica/webkit-768-funil.png)

*Funil em 768 px (WebKit).*

## 8. O que não foi avaliado

- Um **iPhone real** (Safari do iOS): barra de endereço, teclado, área segura, rolagem com inércia, zoom ao focar um campo.
- Outros navegadores e aparelhos (Safari no Mac, Firefox, Android) e a orientação horizontal do celular.
- **Leitores de tela** (VoiceOver, TalkBack): só foram conferidos os atributos (roles, rótulos, foco) e o contraste.
- Os caminhos de **sucesso que gravam dados** (criar cliente, pedido, entrada de estoque, concluir pendência): como a avaliação foi só de leitura, foram observadas as telas, as validações e as recusas, não a mensagem final depois de gravar.
- **Listas longas** (centenas de clientes, pedidos e tecidos), nomes muito longos e dados reais do revendedor: a demonstração tem poucas linhas, então ordenação, paginação e desempenho ficaram fora.
- Avaliação com **mais de um avaliador** e **teste com usuários**.

## 9. Referências

- Nielsen, J. *10 Usability Heuristics for User Interface Design*, Nielsen Norman Group.
- Nielsen, J. *Severity Ratings for Usability Problems*, Nielsen Norman Group.
- WCAG 2.1, critério 1.4.3 (contraste mínimo de 4,5:1 para texto pequeno).
