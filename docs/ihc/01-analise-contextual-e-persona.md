# IHC 01 — Análise contextual e persona

**Projeto:** Connect CRM — LR Representações  
**Disciplina:** Interface Humano-Computador (IHC)  
**Responsável:** Yan Santos  
**Versão de referência:** branch `release/v1.0.0` (commit `78b0427`), que dará origem à tag `v1.0.0`  
**Data de consulta ao repositório:** 05/12/2026

## 1. Resumo

O Connect CRM foi feito para um único usuário: um revendedor autônomo de tecidos que vende por metro e atende os clientes quase só pelo WhatsApp. Antes do sistema, ele controlava clientes, estoque e pagamentos de memória, em anotações e nas conversas do celular. Este documento descreve esse contexto, a persona construída a partir dele e como cada necessidade virou uma tela.

## 2. Contexto do negócio

| Aspecto | Situação | Evidência |
|---|---|---|
| Empresa | LR Representações, revenda autônoma de tecidos | [AGENTS.md](../../AGENTS.md), introdução |
| Clientes | Lojas, ateliês e confecções | [AGENTS.md](../../AGENTS.md), introdução |
| Canal de atendimento | WhatsApp | [AGENTS.md](../../AGENTS.md), introdução |
| Como vende | Por metro, e só o que tem em estoque | [AGENTS.md](../../AGENTS.md), seções 6.2 e 6.6 |
| Estoque controlado | Só o próprio, não o do sócio | [AGENTS.md](../../AGENTS.md), introdução |
| Catálogo | Tecido com preço por metro; a cor fica no estoque, com saldo próprio | [AGENTS.md](../../AGENTS.md), seção 5.1 |
| Fora do escopo do MVP | Cadastro de usuários e perfis, API do WhatsApp, pagamento parcelado, controle com o sócio, exportação de relatórios | [AGENTS.md](../../AGENTS.md), seção 9 |

**Como era antes do sistema:** os requisitos foram levantados em conversas com o revendedor. Ele controlava o negócio de memória, em anotações e pelas conversas do celular, o que gerava três problemas: esquecer de dar retorno ao cliente, não saber na hora quantos metros tinha de cada tecido e cor, e perder o controle de quem ainda não tinha pago. Esse diagnóstico está no roteiro de apresentação da equipe; o TAP descreve o mesmo cenário de forma geral (planilhas, mensagens e anotações dispersas).

## 3. Contexto de uso

| Pergunta | Resposta | Evidência |
|---|---|---|
| Quem usa? | Uma única pessoa, o revendedor. O MVP tem um único usuário, sem perfis de acesso | [AGENTS.md](../../AGENTS.md), seção 5.1 |
| Onde usa? | No computador e no celular. A interface se adapta a computador, tablet e celular | [PR #107](https://github.com/connect-crm-lr/connect-crm/pull/107) |
| Com que frequência? | No dia a dia: o Dashboard abre com as pendências de hoje | [manual do usuário](../manual-do-usuario.md), seção 3 |
| Em que situação? | Entre uma conversa e outra no WhatsApp, ao receber mercadoria e ao fechar uma venda | [manual do usuário](../manual-do-usuario.md), seções 4 a 9 |
| Experiência com sistemas | Sem conhecimento técnico. O requisito de usabilidade (RNF-001) pede interface simples, para usuários sem conhecimento técnico, e satisfação acima de 80% | ERS no *Modelo de projeto de software*, seção 5.2; [plano de testes](../plano-de-testes.md), seção 1 |

## 4. Persona

A persona é um personagem fictício, construído a partir do usuário real. O nome é inventado; os comportamentos e as necessidades vêm das evidências acima.

| Campo | Descrição |
|---|---|
| **Nome** | Roberto (fictício) |
| **Papel** | Revendedor autônomo de tecidos, dono da própria carteira de clientes |
| **Rotina** | Atende lojas, ateliês e confecções pelo WhatsApp; vende tecido por metro; faz ligações e visitas e envia mostruários |
| **Ferramentas hoje** | Celular, WhatsApp, anotações e a própria memória |
| **Objetivos** | Não esquecer nenhum retorno; saber na hora quanto tem de cada tecido e cor; saber quem ainda não pagou; ver quanto vendeu no mês |
| **Frustrações** | Perder o fio da conversa com o cliente; vender um tecido que já acabou; cobrar sem saber se o pedido já foi pago |
| **Relação com tecnologia** | Usa bem o celular e o WhatsApp, mas não é técnico. Quer telas diretas, com termos do ramo (metro, cor, mostruário) |
| **Frase** | "Eu preciso abrir o sistema e saber o que fazer hoje." |

A frase é uma síntese da equipe, não uma citação do usuário. As falas reais do revendedor estão no [teste de aceitação](../teste-aceitacao.md): ele avaliou o sistema como intuitivo e fácil de usar, com nota SUS 90.

## 5. Das necessidades às telas

| Necessidade da persona | Tela ou recurso | Como atende | Evidência |
|---|---|---|---|
| Saber o que fazer hoje | Dashboard | Mostra pendências de hoje, negociações por etapa, vendas do mês e estoque baixo | [manual](../manual-do-usuario.md), seção 3 |
| Não esquecer retornos | Ficha do cliente → Follow-ups | Retorno com data; o atrasado aparece marcado e vai para o Dashboard | [manual](../manual-do-usuario.md), seção 5.2 |
| Lembrar o que já foi conversado | Ficha do cliente → Interações | Registro de cada conversa, ligação ou visita | [manual](../manual-do-usuario.md), seção 5.1 |
| Falar com o cliente sem copiar número | Clientes → botão WhatsApp | Abre a conversa com uma mensagem pronta, que muda conforme a tag | [manual](../manual-do-usuario.md), seção 4.3 |
| Separar quem compra o quê | Clientes → tags | Tags como "Linho" ou "Moda Festa", criadas na hora e usadas como filtro | [manual](../manual-do-usuario.md), seções 4.1 e 4.2 |
| Acompanhar as negociações | Funil | Cartões por etapa, de Primeiro contato a Fechada ou Perdida | [manual](../manual-do-usuario.md), seção 6 |
| Saber quanto tem de cada tecido e cor | Estoque | Saldo em metros por tecido e cor, com destaque abaixo de 20 m | [manual](../manual-do-usuario.md), seção 8 |
| Não vender o que acabou | Novo Pedido | Recusa a venda com "Estoque insuficiente" e não grava nada | [manual](../manual-do-usuario.md), seção 9 |
| Saber quem não pagou | Ficha do cliente → Pedidos; marca "Pedido em aberto" | Pedido nasce "Em aberto" até ser marcado como pago | [manual](../manual-do-usuario.md), seção 10 |
| Ver quanto vendeu | Histórico de Vendas | Pedidos por período e status, com total sem os cancelados | [manual](../manual-do-usuario.md), seção 11 |

## 6. Validação com o usuário

O teste de aceitação de 22/11/2026, com o revendedor real, confirmou que as telas atendem a essas necessidades: 5 de 5 tarefas concluídas, 4 sem ajuda, e nota SUS 90 ([teste-aceitacao.md](../teste-aceitacao.md)). A tarefa que precisou de orientação, registrar uma interação, gerou o atalho "Registrar interação" no topo da ficha ([PR #93](https://github.com/connect-crm-lr/connect-crm/pull/93)).

O próprio registro avisa o limite desse resultado: houve um único respondente, que tem vínculo com a equipe.

## 7. Referências

- [AGENTS.md](../../AGENTS.md), [manual-do-usuario.md](../manual-do-usuario.md), [plano-de-testes.md](../plano-de-testes.md) e [teste-aceitacao.md](../teste-aceitacao.md).
- [connect-crm-roadmap.md](../connect-crm-roadmap.md), seção 1.
- TAP do projeto (documento *Modelo de projeto de software*, seção 3).
- COOPER, A. *The Inmates Are Running the Asylum*. Sams, 1999 (origem do conceito de persona).
- BARBOSA, S. D. J.; SILVA, B. S. *Interação Humano-Computador*. Rio de Janeiro: Elsevier, 2010.
