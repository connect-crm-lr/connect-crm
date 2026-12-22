# Como contribuir com o Connect CRM

Este guia explica como a equipe trabalha no repositório: branches, commits, labels, pull requests e revisão. Siga-o em toda issue.

---

## 1. Fluxo de branches (Git Flow)

| Branch | Para que serve |
|---|---|
| `main` | Só versões fechadas. Cada versão recebe uma tag (`v0.1.0`, `v0.2.0`...). Ninguém commita direto. |
| `develop` | Branch de integração. Todo PR vai para ela. Ninguém commita direto. |
| `tipo/descricao-curta` | Uma branch por issue, criada a partir da `develop` atualizada. |
| `release/vX.Y.Z` | Criada no fechamento de uma versão. Só recebe correções, por PR. Passo a passo em [docs/processo-release.md](docs/processo-release.md). |
| `hotfix/descricao-curta` | Correção urgente de algo que já está na `main`. |

As branches `main` e `develop` são protegidas: não aceitam push direto, force push nem exclusão, e só recebem código por PR aprovado.

### Nome das branches

Padrão: **`tipo/descricao-curta`**, em minúsculas, com palavras separadas por hífen. O tipo é o mesmo dos commits (seção 2).

| Exemplo | Quando |
|---|---|
| `feat/clientes-api` | nova funcionalidade |
| `fix/telefone-whatsapp` | correção de defeito |
| `docs/contributing` | documentação |
| `ci/github-actions` | pipeline de CI |
| `chore/esqueleto-backend` | configuração do repositório |

### Criar a branch de uma issue

```bash
git checkout develop
git pull
git checkout -b tipo/descricao-curta
```

---

## 2. Commits (Conventional Commits)

Formato: **`tipo(escopo): descrição no imperativo`**, em português.

```
feat(clientes): adiciona cadastro de cliente
fix(estoque): impede saldo negativo na entrada
docs(readme): explica como subir o banco
```

| Tipo | Uso |
|---|---|
| `feat` | nova funcionalidade |
| `fix` | correção de defeito |
| `docs` | só documentação |
| `style` | formatação, sem mudar lógica |
| `refactor` | melhoria de código sem mudar comportamento |
| `test` | testes novos ou ajustados |
| `build` | dependências ou sistema de build |
| `ci` | pipeline de integração contínua |
| `chore` | manutenção e configuração do repositório |
| `perf` | melhoria de desempenho |

**Escopo** = a parte do sistema afetada: `clientes`, `tags`, `estoque`, `pedidos`, `funil`, `backend`, `frontend`, `database`...

**Boas práticas:**

- Commits pequenos, cada um com uma mudança só.
- Antes de commitar, confira o `git status` e adicione os arquivos pelo nome (evite `git add .`).
- Nunca commite o `.env`, senhas, `node_modules/`, `dist/` ou `target/`.

---

## 3. Labels

### Prioridade

| Label | Quando usar |
|---|---|
| `prioridade: alta` | bloqueia outras issues ou faz parte do núcleo do sistema |
| `prioridade: média` | importante, mas não bloqueia ninguém |
| `prioridade: baixa` | melhoria que pode esperar |

### Tipo de manutenção (ISO/IEC 14764)

| Label | Quando usar |
|---|---|
| `manutenção: corretiva` | corrige um defeito |
| `manutenção: adaptativa` | adapta a mudanças de ambiente (versões, dependências, infraestrutura) |
| `manutenção: perfectiva` | melhora ou amplia uma funcionalidade existente |
| `manutenção: preventiva` | previne problemas futuros (refatoração, redução de dívida técnica) |

Em **implementação nova** ou configuração inicial, nenhuma label de manutenção se aplica. No PR, marque "Não se aplica" na seção *Tipo de manutenção* do template.

---

## 4. Pull requests

1. **Traga a `develop` atualizada para a sua branch** antes de abrir o PR e resolva os conflitos:

```bash
   git checkout develop
   git pull
   git checkout sua-branch
   git merge develop
```

2. **Abra o PR sempre para a `develop`** (exceto `release/` e `hotfix/`). Correção de homologação durante uma release vai para a `release/vX.Y.Z`.
3. **Preencha o template inteiro**: descrição, `Closes #número`, tipo de mudança, tipo de manutenção, como testar e checklist.
4. **Na lateral:** milestone da versão, label de prioridade e um revisor.
5. **O CI precisa estar verde** (build, testes e lint). PR com CI vermelho não é mergeado.
6. **1 aprovação de outro integrante.** O autor não aprova o próprio PR.
7. **Quem faz o merge é o autor**, com **merge commit**, e depois apaga a branch.
8. Depois do merge, atualize a máquina:

```bash
   git checkout develop
   git pull
   git branch -d sua-branch
```

### 4.1 PRs do Dependabot

O Dependabot (`.github/dependabot.yml`) abre toda semana PRs para a `develop` com atualizações de dependências: npm (`frontend/` e `e2e/`), Maven e Docker (`backend/`) e GitHub Actions. Atualizações menores e de correção chegam agrupadas num só PR por ecossistema.

- Trate como qualquer outro PR: **CI verde** e **1 aprovação** de outro integrante, com a mesma revisão da seção 5.
- Atualização de **versão maior** vem em PR separado: leia as notas de versão e teste a tela ou o fluxo afetado antes de aprovar.
- PR com CI vermelho não é mergeado; feche-o ou espere a próxima versão do pacote.

---

## 5. Revisão de código

Quem revisa confere:

- [ ] O PR faz **só o que a issue pede**, sem mexer em arquivos de outras issues
- [ ] Segue o modelo de dados (migrations em `backend/src/main/resources/db/migration/`) e as regras do `AGENTS.md`
- [ ] Os testes passam e as regras de negócio do back têm teste
- [ ] Se o PR corrige um bug, há um teste de regressão que reproduz o bug (seção 6.1)
- [ ] Não há arquivo estranho no diff (`.env`, `node_modules`, arquivos criados por engano)
- [ ] O template do PR está preenchido e o CI está verde

Se algo precisa mudar, use **Request changes** com comentários claros. Se está tudo certo, **Approve**.

---

## 6. Definição de pronto

Uma issue só é fechada quando:

- [ ] o código compila e a aplicação sobe
- [ ] os testes passam (e, no back, a regra de negócio tem teste do service)
- [ ] o CI está verde
- [ ] o PR foi aprovado e mergeado na `develop`
- [ ] o autor consegue explicar cada classe e arquivo que criou
- [ ] o relatório do PR está no Obsidian da equipe
- [ ] se a issue é um bug, o teste de regressão da seção 6.1 entrou no mesmo PR

### 6.1 Correção de bug: teste de regressão obrigatório

Todo bug corrigido ganha um teste que **reproduz o bug** e fica no repositório para sempre. Como o CI roda todos os testes em cada PR, o mesmo bug não volta sem o CI acusar.

1. **Reproduza antes de corrigir.** Escreva o teste e confirme que ele **falha** com o código atual. Teste que não falha não prova nada.
2. **Corrija até o teste passar**, sem mudar o que o teste espera.
3. **Escolha o nível do teste** pelo lugar do bug:

| O bug está em… | Teste | Onde |
|---|---|---|
| regra de negócio | unitário do service (JUnit 5 + Mockito) | `backend/src/test/.../service/` |
| validação, rota ou status HTTP | teste de controller | `backend/src/test/.../controller/` |
| SQL, transação, fuso horário ou concorrência | teste de integração com o PostgreSQL | `backend/src/test/.../repository/` ou `*IntegrationTest` |
| fluxo de tela | teste de sistema (Playwright) | `e2e/` |

4. **Identifique o teste** pela issue do bug:
   - Java: `@Tag("regressao")` e `@DisplayName("Regressão #101: ficha atualiza depois de editar")`.
   - Playwright: título começando com `Regressão #101:`.
5. **No PR**, preencha a seção "Teste de regressão" do template com o nome do teste.
6. **Teste o comportamento**, não detalhes internos: o que a API devolve ou o que o usuário vê. Assim uma refatoração não quebra o teste à toa.
7. **Quando não cabe teste automatizado** (deploy, configuração externa, processo), marque "Não se aplica" no PR e diga qual verificação impede o problema de voltar (checagem de saúde, script, regra no `AGENTS.md`).

Para rodar só os testes de regressão:

```bash
cd backend
./mvnw test -Dgroups=regressao
cd ../e2e
npx playwright test --grep "Regressão"
```

---

## 7. Onde rodar cada comando

| Comando | Pasta |
|---|---|
| `docker compose ...` | `database/` |
| `mvnw ...` (Windows: `mvnw.cmd`) | `backend/` |
| `npm ...` | `frontend/` |
| `git ...` | qualquer pasta do repositório |

Para subir o ambiente do zero, veja o [README](README.md).

---

## 8. Como comentar o código

O comentário explica o **porquê**: a regra de negócio ou a decisão técnica que o código sozinho não mostra. O que o código já diz não precisa de comentário.

**Fica:**

- regra de negócio e validação, citando o RF, RD ou a regra do `AGENTS.md` quando houver;
- decisão técnica que não é óbvia (trava no estoque, transação, configuração do Hikari, CORS, JWT, Actuator);
- os marcadores de padrão de projeto (`// Padrão Factory Method: ...`), exigidos pelo `AGENTS.md` (seção 8.1);
- aviso de segurança ou de comportamento inesperado.

**Sai:**

- comentário que só repete o código;
- código comentado (o histórico fica no Git);
- histórico e datas ("Etapa 6", "antes era assim", "corrigido em ...", número de issue);
- TODO ou FIXME já resolvido;
- qualquer menção a ferramenta de geração de código.

**Estilo:** português, frases curtas, o porquê em 1 ou 2 linhas. Javadoc só em método público de service com regra de negócio relevante; no resto, `//`.

### Exemplos de comentário que fica

```java
// Trava as linhas do pedido (SELECT ... FOR UPDATE): o segundo pedido espera e lê o saldo já
// descontado, então dois pedidos não vendem o mesmo metro (regra 6.1).
```

```yaml
# Sem conexões ociosas guardadas (minimum-idle 0), o Neon consegue dormir com a API ligada.
minimum-idle: 0
```

### Exemplos de comentário que sai

```java
// salva o cliente
clienteRepository.save(cliente);
```

```jsx
{/* Cabeçalho */}
<div style={styles.header}>
```
