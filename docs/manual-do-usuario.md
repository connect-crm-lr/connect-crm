# Manual do usuário — Connect CRM

Este manual é para quem usa o Connect CRM no dia a dia da **LR Representações**. Ele mostra cada tela e explica, passo a passo, as tarefas mais comuns: cadastrar clientes, anotar conversas e retornos, acompanhar negociações, cuidar do catálogo e do estoque e registrar vendas.

> [!NOTE]
> Os prints foram tirados em 03/12/2026, num ambiente de teste com **dados de demonstração**, num computador com tela de 1440 px de largura. No sistema de verdade, você verá os seus clientes, tecidos e pedidos.

## Sumário

1. [Acessar o sistema](#1-acessar-o-sistema)
2. [Menu e navegação](#2-menu-e-navegação)
3. [Dashboard: o resumo do dia](#3-dashboard-o-resumo-do-dia)
4. [Clientes](#4-clientes)
5. [Ficha do cliente: interações, follow-ups e pedidos](#5-ficha-do-cliente-interações-follow-ups-e-pedidos)
6. [Funil de negociações](#6-funil-de-negociações)
7. [Catálogo de tecidos](#7-catálogo-de-tecidos)
8. [Estoque](#8-estoque)
9. [Novo pedido](#9-novo-pedido)
10. [Marcar pedido como pago ou cancelar](#10-marcar-pedido-como-pago-ou-cancelar)
11. [Histórico de vendas](#11-histórico-de-vendas)
12. [Empresa: seus dados e a logo](#12-empresa-seus-dados-e-a-logo)
13. [Dúvidas frequentes](#13-dúvidas-frequentes)

---

## 1. Acessar o sistema

![Página inicial do Connect CRM](img/manual/01-landing.png)

1. Abra o navegador (Chrome, Edge, Safari ou Firefox) e acesse **https://connectcrmlr.com.br**.
2. A página inicial apresenta o sistema. Clique em **Entrar**, no canto superior direito.
3. Na tela de login, digite o seu **e-mail** e a sua **senha** e clique em **Entrar**.

![Tela de login](img/manual/02-login.png)

- O ícone de olho, dentro do campo de senha, mostra ou esconde o que você digitou.
- Se você já estiver logado, o botão **Entrar** da página inicial leva direto ao Dashboard.
- O acesso fica salvo por algumas horas. Depois disso, o sistema pede o login de novo.

**Esqueci minha senha:** o link abaixo do campo de senha abre uma tela com o aviso *"Nesta versão do sistema não há envio de e-mail. Para redefinir a senha, fale com o responsável pelo sistema."* Não há campo de e-mail nem envio de link. Use o botão *Voltar ao login* para sair da tela e peça à equipe que cuida do sistema para trocar a senha.

> [!TIP]
> O sistema funciona também no celular e no tablet, pelo navegador. No celular, o menu fica escondido: toque no ícone de três linhas, no topo, para abri-lo.

---

## 2. Menu e navegação

O menu fica à esquerda e leva a todas as telas. A tela aberta aparece destacada.

| Item | Para que serve |
|---|---|
| **Dashboard** | resumo do dia: vendas do mês, pendências, negociações e estoque baixo |
| **Clientes** | lista de clientes, busca, filtro por tag, WhatsApp e a ficha de cada cliente |
| **Funil** | negociações em andamento, separadas por etapa |
| **Catálogo** | tecidos que você vende, com o preço por metro |
| **Estoque** | metros disponíveis de cada tecido em cada cor, e a chegada de mercadoria |
| **Novo Pedido** | registrar uma venda |
| **Histórico de Vendas** | pedidos feitos, por período e status |
| **Empresa** | os dados e a logo da sua empresa, que aparecem no PDF do pedido |

Para sair, clique em **Sair**, no pé do menu.

---

## 3. Dashboard: o resumo do dia

![Dashboard](img/manual/03-dashboard.png)

É a primeira tela depois do login. No topo ficam quatro números:

| Quadro | O que mostra |
|---|---|
| **Vendas do mês** | soma dos pedidos do mês. Pedidos cancelados não entram. Abaixo do total, duas linhas mostram como esse valor se divide: **Recebido** (em verde, pedidos já pagos) e **A receber** (em amarelo-escuro, pedidos em aberto, ainda não pagos). Recebido + A receber = Vendas do mês |
| **Pedidos no mês** | quantos pedidos foram feitos no mês |
| **Pendências de hoje** | retornos marcados para hoje ou atrasados |
| **Estoque baixo** | quantas combinações de tecido e cor têm menos de 20 m |

Mais abaixo:

- **Pendências de hoje:** a lista dos retornos (follow-ups) de hoje e dos atrasados, com o cliente e o que precisa ser feito. Quando terminar, clique em **Concluir**. Só aparecem pendências de clientes ativos.
- **Negociações por etapa:** quantas negociações há em cada etapa do funil.
- **Tecidos com estoque baixo:** os tecidos e cores com menos de 20 m.

> [!TIP]
> Comece o dia pelas **Pendências de hoje** e olhe o **estoque baixo** antes de oferecer um tecido.

---

## 4. Clientes

![Lista de clientes](img/manual/04-clientes.png)

A lista mostra as lojas, ateliês e confecções que você atende, com cidade, tags e a situação. A marca **Pedido em aberto** indica que o cliente tem um pedido ainda não pago.

### 4.1 Buscar e filtrar

- **Buscar:** digite parte do nome no campo **Buscar por nome...**. A lista filtra enquanto você digita.
- **Filtrar por tag:** as tags mostram o que cada cliente costuma comprar (ex.: *Camisaria*, *Moda Infantil*). Clique numa tag para ver só esses clientes. Clique em **Todos** para voltar à lista completa.
- **Mostrar inativos:** marque essa opção para ver também os clientes desativados.

### 4.2 Cadastrar um cliente

![Cadastro de novo cliente](img/manual/05-clientes-novo-cliente.png)

1. Clique em **Novo Cliente**.
2. Preencha os campos. Só **Nome** e **Telefone (WhatsApp)** são obrigatórios.
   - **Telefone:** digite com DDD, por exemplo *(62) 99999-8888*.
   - **CPF/CNPJ:** CPF com 11 dígitos ou CNPJ com 14.
   - **UF:** a sigla do estado com 2 letras (ex.: *GO*).
   - **Tags:** digite o nome da tag e aperte **Enter**. Se a tag já existir, mesmo escrita com letras maiúsculas ou minúsculas diferentes, o sistema usa a que já existe.
3. Clique em **Salvar**.

Se algum campo estiver errado, a mensagem aparece logo abaixo dele.

### 4.3 Chamar no WhatsApp

Clique no botão **WhatsApp** da linha do cliente. O WhatsApp abre numa nova aba com uma mensagem pronta:

- sem tag selecionada: *"Olá <cliente>, como podemos ajudar hoje?"*;
- com uma tag selecionada: *"Olá <cliente>, acabou de chegar um novo mostruário de <tag>, posso agendar uma visita?"*.

Você pode mudar o texto antes de enviar. O sistema **não envia nada sozinho**: ele só abre a conversa.

> [!TIP]
> Chegou mostruário novo de camisaria? Clique na tag **Camisaria** e chame cada cliente da lista com a mensagem já pronta.

### 4.4 Excluir uma tag

Cada tag do filtro tem um **×**. Ao clicar, o sistema avisa em quantos clientes a tag está e pede confirmação. Excluir a tag tira a tag desses clientes, mas **não apaga nenhum cliente**.

---

## 5. Ficha do cliente: interações, follow-ups e pedidos

![Ficha do cliente](img/manual/06-ficha-dados.png)

Na lista de clientes, clique em **Ver ficha**. A ficha abre ao lado da lista. Para fechar, use o **×** no canto superior.

No topo da ficha ficam:

- um **aviso amarelo** quando o cliente tem pedido em aberto, com o valor e a data da última compra;
- o nome e o telefone;
- os botões **Registrar interação**, **Editar**, **Enviar WhatsApp** e **Desativar** (ou **Reativar**, se o cliente estiver desativado).

A ficha tem quatro abas: **Dados**, **Interações**, **Follow-ups** e **Pedidos**. Quando você edita o cliente, a ficha já mostra os dados novos.

### 5.1 Registrar uma interação

Uma **interação** é uma conversa que **já aconteceu**: uma troca de mensagens, uma ligação, uma visita.

![Aba Interações](img/manual/07-ficha-interacoes.png)

1. Na ficha, clique em **Registrar interação** (ou em **+ Registrar interação**, na aba **Interações**).
2. Escolha o **tipo**: WhatsApp, Ligação, Visita ou Outro.
3. Confira a **data**. Ela já vem com a data de hoje e não pode ser no futuro.
4. Escreva a **descrição**: o que foi conversado.
5. Clique em **Registrar**.

![Registrar interação](img/manual/08-ficha-registrar-interacao.png)

A interação aparece na aba **Interações**, da mais recente para a mais antiga.

### 5.2 Criar e concluir um follow-up

Um **follow-up** é um retorno que **você ainda vai fazer**, com data marcada. Ex.: *"Ligar para confirmar o mostruário"*.

![Aba Follow-ups](img/manual/09-ficha-follow-ups.png)

1. Na aba **Follow-ups**, clique em **+ Novo Follow-up**.
2. Escolha a **data prevista** e escreva a **descrição**.
3. Clique em **Salvar**.

![Novo follow-up](img/manual/10-ficha-novo-follow-up.png)

- Os follow-ups ficam em **Pendentes** até você clicar em **Concluir**. Depois, passam para **Concluídos**.
- Se a data já passou, o follow-up mostra a marca **ATRASADO**.
- Os pendentes de hoje e os atrasados também aparecem no **Dashboard**, em *Pendências de hoje*.

### 5.3 Pedidos do cliente

A aba **Pedidos** mostra todos os pedidos do cliente, com os itens, o valor e o status. É nela que você marca um pedido como pago ou cancela um pedido (veja a [seção 10](#10-marcar-pedido-como-pago-ou-cancelar)).

### 5.4 Editar, desativar e reativar

- **Editar:** abre o mesmo formulário do cadastro, com os dados atuais.
- **Desativar:** o sistema pede confirmação. O cliente sai das listas e não pode receber pedidos nem negociações. Nada é apagado: o histórico continua guardado.
  - Não é possível desativar um cliente que tem **pedido em aberto** ou **negociação em andamento**. Nesse caso, o sistema avisa o que precisa ser resolvido antes.
- **Reativar:** marque **Mostrar inativos** na lista, abra a ficha do cliente e clique em **Reativar**.

---

## 6. Funil de negociações

![Funil de negociações](img/manual/12-funil.png)

O funil mostra as negociações como cartões, em cinco colunas, uma para cada etapa da venda:

| Etapa | Quando usar |
|---|---|
| **Primeiro contato** | começou a conversa sobre uma compra |
| **Mostruário enviado** | o cliente recebeu as amostras |
| **Aguardando resposta** | você está esperando a decisão do cliente |
| **Fechada** | o cliente comprou (o cartão mostra **GANHO**) |
| **Perdida** | o cliente não comprou |

Cada cartão mostra o cliente, a descrição e a data da última mudança. O botão verde abre o WhatsApp do cliente com uma mensagem sobre a negociação.

### 6.1 Criar uma negociação

![Nova negociação](img/manual/13-funil-nova-negociacao.png)

1. Clique em **Nova Negociação**.
2. Escolha o **cliente** e escreva uma **descrição** (ex.: *Proposta de Linho Natural - 200 m*).
3. Clique em **Criar negociação**. Ela começa em **Primeiro contato**.

Só aparecem clientes ativos.

### 6.2 Mover uma negociação de etapa

Há dois jeitos:

- **Arrastar:** clique no cartão, arraste até a coluna da nova etapa e solte. O cartão muda na hora.
- **Escolher a etapa:** no campo **Etapa** do cartão, escolha a nova etapa. O sistema pede confirmação (*"Mover para ...?"*). Clique em **Confirmar** ou em **Cancelar**.

![Confirmação ao mudar a etapa](img/manual/13b-funil-mover-confirmacao.png)

No celular, as colunas ficam lado a lado: deslize para o lado para ver as outras etapas.

### 6.3 Quando a negociação é fechada

Ao mover um cartão para **Fechada**, o sistema pergunta: **"Criar pedido para este cliente?"**

- **Criar pedido:** abre o [Novo Pedido](#9-novo-pedido) com o cliente da negociação já escolhido.
- **Agora não:** só move o cartão. Você pode criar o pedido depois.

---

## 7. Catálogo de tecidos

![Catálogo de tecidos](img/manual/14-catalogo.png)

O catálogo mostra os tecidos que você vende, com foto, composição, gramatura, largura e **preço por metro**. Use a busca para encontrar um tecido pelo nome ou pela composição (ex.: *algodão*).

> A **cor não fica no catálogo**. O mesmo tecido pode ter várias cores, e cada cor é controlada no **Estoque**.

### 7.1 Cadastrar um tecido

![Novo tecido](img/manual/15-catalogo-novo-tecido.png)

1. Clique em **Novo Tecido**.
2. Preencha os campos. Só **Nome** e **Preço por metro** são obrigatórios.
   - **Foto do tecido (opcional):** clique em *Escolher arquivo* e selecione uma imagem JPEG, PNG ou WebP do seu computador ou celular. O sistema reduz a foto sozinho (no máximo 1200 pixels) e mostra uma prévia. Se a foto continuar maior que 2 MB depois de reduzida, aparece um aviso abaixo do campo: escolha uma imagem menor. Para tirar a foto, clique em **Remover foto** e salve.
   - **ou URL da foto (opcional):** o endereço de uma imagem na internet, começando com *https://*. Só é usada se o tecido não tiver foto enviada. Sem nenhuma foto, o cartão mostra uma estampa no lugar.
   - **Composição:** ex.: *100% Algodão*.
   - **Gramatura (g/m²)** e **Largura (m)**.
3. Clique em **Salvar**.

### 7.2 Editar, desativar e reativar

- **Editar:** muda os dados do tecido. Mudar o preço **não altera pedidos antigos**: cada pedido guarda o preço do dia da venda.
- **Desativar:** o sistema pede confirmação. O tecido sai do catálogo e do estoque e não pode mais ser vendido. Nada é apagado.
- **Reativar:** marque **Mostrar inativos** e clique em **Reativar** no cartão do tecido.

---

## 8. Estoque

![Estoque](img/manual/16-estoque.png)

O estoque mostra quantos **metros** você tem de cada tecido em cada cor. Todo o estoque é em metros: não há controle de peças ou rolos.

- Cada linha mostra o tecido, o **código** da cor (quando houver), a **cor** e a metragem disponível.
- A marca **baixo** aparece quando há **menos de 20 m**.
- Use a busca para filtrar pelo nome do tecido, pela cor ou pelo código.
- Tecidos desativados não aparecem aqui.

### 8.1 Registrar a chegada de tecido

![Registrar entrada de estoque](img/manual/17-estoque-registrar-entrada.png)

1. Clique em **Registrar entrada**.
2. Escolha o **tecido**.
3. Informe a **cor** (ex.: *Marinho*) e, se houver, o **código** (ex.: *05*).
4. Informe a **metragem** que chegou e confira a **data de entrada** (já vem com a data de hoje).
5. Clique em **Registrar**.

O sistema mostra a confirmação com o **saldo atual**. Se o tecido já tinha estoque naquela cor, a metragem é **somada**. Se a cor é nova, o sistema cria a linha.

---

## 9. Novo pedido

![Novo pedido preenchido](img/manual/18b-novo-pedido-preenchido.png)

A tela tem três partes e um resumo à direita.

1. **Cliente:** escolha o cliente. Se você veio do funil (negociação fechada), o cliente já vem escolhido.
2. **Itens do pedido:**
   - em **Tecido e cor**, escolha o tecido na cor desejada;
   - informe a **metragem** e clique em **Adicionar Tecido**;
   - o preço por metro vem do catálogo, e o subtotal é calculado na hora;
   - para tirar um item, clique em **Remover**. Para mudar a metragem, edite o número na linha do item.
3. **Pagamento:** escolha a **forma de pagamento** (À vista, Cartão, Boleto ou Cheque). Marque **Pago no ato** se o cliente já pagou.

Confira o **Resumo** e o **Total do pedido** e clique em **Finalizar e Criar Pedido**. O sistema mostra o número do pedido (ex.: *#P-0025*) e o status: **Em aberto** ou, se você marcou *Pago no ato*, **Pago**.

**Como a venda funciona:**

- Só dá para vender o que existe no estoque. Se faltar, o sistema avisa, por exemplo: *"Estoque insuficiente: Linho Bege 102 tem 18 m"*. Nesse caso, nada é gravado.
- Ao criar o pedido, a metragem **sai do estoque** na hora.
- O mesmo tecido e cor aparece uma vez no pedido. Se você adicionar de novo, a metragem é somada na linha que já existe.
- O total é calculado pelo sistema: metragem × preço por metro de cada item.
- Clientes desativados e tecidos desativados não aparecem para venda.

---

## 10. Marcar pedido como pago ou cancelar

![Aba Pedidos da ficha do cliente](img/manual/11-ficha-pedidos.png)

Os pedidos são pagos ou cancelados pela **ficha do cliente**, na aba **Pedidos**:

1. Abra **Clientes**, clique em **Ver ficha** no cliente e abra a aba **Pedidos**.
2. Em cada pedido:
   - **Marcar como pago** (só em pedidos *Em aberto*): o sistema pede confirmação e muda o status para **Pago**. A marca *Pedido em aberto* some do cliente, se não houver outro pedido em aberto.
   - **Cancelar pedido** (em pedidos *Em aberto* ou *Pago*): o sistema avisa que a metragem volta ao estoque e que o cancelamento é **definitivo**. Ao confirmar, o status muda para **Cancelado**.

Um pedido cancelado continua no histórico, mas não entra nas vendas do mês nem no total do período.

---

## 11. Histórico de vendas

![Histórico de vendas](img/manual/19-historico-vendas.png)

O histórico lista os pedidos com número, cliente, data, itens, forma de pagamento, total e status (**Em aberto**, **Pago** ou **Cancelado**).

- **Período:** a tela abre com o mês atual (do dia 1º até hoje). Mude a **Data inicial** e a **Data final** para ver outro período.
- **Status:** escolha **Todos**, **Em aberto**, **Pago** ou **Cancelado**.
- **Buscar:** digite o nome do cliente ou o número do pedido.
- **Total do período:** a soma dos pedidos do período e do status escolhidos. Pedidos cancelados não entram. A busca não muda esse total.

Para pagar ou cancelar um pedido, use a ficha do cliente (veja a [seção 10](#10-marcar-pedido-como-pago-ou-cancelar)).

---

## 12. Empresa: seus dados e a logo

Na tela **Empresa** você cadastra os dados da sua empresa e a logo. Eles aparecem no cabeçalho do **PDF do pedido**.

### 12.1 Cadastrar os dados

1. Clique em **Empresa** no menu.
2. Preencha o **Nome** (obrigatório). **CNPJ**, **Telefone** (com DDD), **E-mail**, **Cidade** e **UF** são opcionais: o que ficar em branco não aparece no PDF.
3. Clique em **Salvar dados**. Para mudar algo depois, edite e salve de novo: os dados são sempre os mesmos, não se cria outra empresa.

### 12.2 Enviar a logo

- A logo só é liberada **depois de salvar os dados** da empresa.
- Use uma imagem **PNG ou JPEG**, de até **1 MB** e até **2000 x 2000 pixels**.
- **Dica:** prefira **PNG com fundo transparente**. O JPEG não tem transparência e aparece no PDF com o fundo da imagem.

1. Clique em **Escolher logo** e selecione o arquivo.
2. Confira a prévia e clique em **Enviar logo**.

Para trocar, clique em **Trocar logo**. Para tirar a logo do PDF, clique em **Remover logo** e confirme.

---

## 13. Dúvidas frequentes

**O WhatsApp não abriu.**
O navegador pode ter bloqueado a nova aba. Veja se aparece um aviso na barra de endereço e permita as janelas do Connect CRM.

**Um cliente sumiu da lista.**
Veja se há texto na busca ou uma tag escolhida no filtro. Se o cliente foi desativado, marque **Mostrar inativos**.

**Não consigo desativar um cliente.**
Ele tem um pedido em aberto ou uma negociação em andamento. Marque o pedido como pago (ou cancele) e mova a negociação para **Fechada** ou **Perdida**; depois, tente de novo.

**Excluí uma tag sem querer.**
Os clientes continuam cadastrados; só a tag foi retirada deles. Crie a tag de novo, editando cada cliente.

**Não consigo vender um tecido.**
O tecido pode estar desativado no catálogo, sem estoque naquela cor ou com menos metros do que o pedido pede. Registre a entrada do tecido no **Estoque** antes de vender.

**Cancelei um pedido por engano.**
O cancelamento é definitivo. Crie um novo pedido com os mesmos itens.

**A primeira tela demorou para abrir.**
O sistema usa servidores gratuitos, que às vezes demoram alguns segundos na primeira consulta do dia. Aguarde e, se aparecer erro, recarregue a página.

**Esqueci a senha.**
Peça à equipe que cuida do sistema para trocá-la. Nesta versão, o *Esqueci minha senha* não envia e-mail.
