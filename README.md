# Giranda Gestão

App de gestão de projetos do Instituto Giranda. Painel geral, página por projeto (quadro, lista, cronograma, calendário e arquivos), minha semana, ficha da tarefa com comentários, histórico, anexos e lembrete, tela de equipe e acessos, e resumo diário por e-mail.

- **Onde roda:** Google Apps Script, na conta `sistema@institutogiranda.com.br`.
- **Dados:** planilha "Giranda Gestão – dados" no Drive dessa conta (abas Pessoas, Projetos, Tarefas, Comentarios, Historico, Envios, Arquivos).
- **Arquivos:** pasta "Giranda Gestão – arquivos", com uma pasta por projeto (já com Fotos e vídeos, Notas fiscais e recibos, Atas e documentos), aberta para quem é do domínio. A aba Arquivos do app cria subpastas e envia arquivos até 35 MB. Maiores vão pelo botão "Abrir no Drive".
- **Quem entra:** só contas @institutogiranda.com.br cadastradas em **Equipe** (no app) ou na aba Pessoas.
  - `equipe` vê e edita tudo, cria, edita e arquiva projetos e cadastra pessoas.
  - `convidada` vê só os projetos listados na coluna `projetos` e edita só as tarefas em que é responsável ou apoio. A regra vale no servidor, não só na tela.
- **Nunca apaga nada:** tarefas são arquivadas (coluna `arquivada` = 1). Projetos são arquivados (`ativo` = 0) e podem ser restaurados. "Excluir de vez" só existe para projeto sem tarefas e sem arquivos: a linha fica na planilha com `ativo` = x e a pasta vazia vai para a lixeira do Drive.

## Arquivos

| Arquivo | No editor do Apps Script |
|---|---|
| `src/Code.gs` | Script `Código` (servidor, permissões, lembretes, setup) |
| `src/Importar.gs` | Script `Importar` (as 61 tarefas do Sítio-Escola) |
| `src/Index.html` | HTML `Index` (a tela) |
| `src/Avatares.html` | HTML `Avatares` (ilustrações da equipe) |
| `src/appsscript.json` | Manifesto (acesso só do domínio, fuso de Brasília) |

## Instalação (uma vez, uns 15 minutos)

Faça no computador, numa janela do Chrome em que **só** a conta `sistema@institutogiranda.com.br` esteja logada. Uma janela anônima serve.

1. **Criar o projeto.** Abra script.google.com → **Novo projeto**. Troque o nome para **Giranda Gestão**.
2. **Manifesto.** Engrenagem (Configurações do projeto) → marque **Mostrar arquivo de manifesto "appsscript.json"**. Volte ao editor, abra `appsscript.json`, apague tudo e cole o conteúdo de `src/appsscript.json`.
3. **Arquivos.**
   - Em `Código.gs`, apague tudo e cole `src/Code.gs`.
   - **+** → Script → `Importar` → cole `src/Importar.gs`.
   - **+** → HTML → `Index` → cole `src/Index.html`.
   - **+** → HTML → `Avatares` → cole `src/Avatares.html`.
   - Salve (Ctrl+S).
4. **Instalar.** No topo, escolha a função **setup** → **Executar** → autorize (Revisar permissões → conta sistema@ → Avançado → Acessar → Permitir). No registro aparecem os links da planilha e da pasta.
5. **Importar o Sítio-Escola.** Escolha a função **importarSitioEscola** → **Executar**. Deve aparecer "61 tarefas importadas".
6. **Conferir as pessoas.** Glenda, Padu e João já entram. Quando a Nariene e a Vania tiverem conta @institutogiranda.com.br, alguém da equipe abre o app → **Equipe** → toca na pessoa → preenche o e-mail. Sem e-mail, a pessoa não entra.
7. **Publicar.** **Implantar** → **Nova implantação** → tipo **App da Web** → Executar como: **Eu (sistema@)** → Quem pode acessar: **Qualquer pessoa em Instituto Giranda** → **Implantar**. Copie a URL que termina em `/exec`.
8. **Mandar para a equipe.** Cada pessoa abre a URL logada com a conta @institutogiranda.com.br.
   - No celular: abra no Chrome → menu ⋮ → **Adicionar à tela inicial**.
   - Se aparecer erro de "não foi possível abrir", é porque há mais de uma conta Google no navegador. Abra numa janela/perfil só com a conta do Giranda.

## Atualizar para uma versão nova

Cole os arquivos novos, salve, rode **setup** uma vez (ele só acrescenta colunas e abas novas, não mexe nos dados) e vá em **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar**. O link continua o mesmo.

Com o [clasp](https://github.com/google/clasp) dá para fazer isso pelo terminal: `clasp login` (com a conta sistema@), copie `.clasp.json.exemplo` para `.clasp.json` com o ID do script e rode `clasp push` e `clasp deploy -i ID_DA_IMPLANTACAO`.

## Lembretes

O setup cria um gatilho que roda de hora em hora. Cada pessoa recebe no máximo **um e-mail por dia**, no horário escolhido em Perfil, com:
- o que vence hoje e o que está atrasado (resumo do dia);
- os lembretes de cada tarefa (No dia, 1 dia antes, 3 dias antes ou 1 semana antes; para o responsável, responsável e apoio, ou toda a equipe do projeto);
- às segundas, o que é seu nos próximos 7 dias (resumo da semana).

A aba **Envios** guarda o que já foi mandado, para não repetir.

## Cuidados

- Não dê acesso de edição à planilha para a equipe. O app escreve nela como sistema@; mexer à mão pode quebrar a leitura.
- A tela não atualiza sozinha enquanto outra pessoa edita. Use **↻ Atualizar dados** ou reabra o app. Ao voltar para a aba depois de 2 minutos, ele recarrega sozinho.

## Testes

`node test/server.test.js` roda o servidor contra uma planilha falsa em memória (permissões, importação, lembretes, arquivos, projetos e equipe).
