/**
 * Giranda Gestão — app de gestão de projetos do Instituto Giranda.
 * Roda no Apps Script da conta sistema@, com os dados numa planilha do Drive.
 * Quem entra: só contas @institutogiranda.com.br cadastradas na aba Pessoas.
 * Nunca apaga nada: tarefas e projetos são arquivados, não removidos.
 */

var DOMINIO = 'institutogiranda.com.br';
var NOME_PLANILHA = 'Giranda Gestão – dados';
var NOME_PASTA = 'Giranda Gestão – arquivos';
var FUSO = 'America/Sao_Paulo';
var ICONE = 'https://joaoborban.github.io/giranda/favicon-64.png'; // a roda de pedrinhas, servida pela casca

var COLS = {
  Pessoas: ['id', 'email', 'nome', 'papel', 'perfil', 'projetos', 'cor', 'ativo', 'lemb_diario', 'lemb_semanal', 'lemb_hora'],
  Projetos: ['id', 'nome', 'nome_longo', 'cor', 'elemento', 'sigla', 'periodo', 'pasta', 'ativo', 'criado_por', 'criado_em', 'descricao', 'drive', 'arquivado_em'],
  Tarefas: ['id', 'projeto', 'etapa', 'macro', 'titulo', 'resp', 'apoio', 'inicio', 'fim', 'status', 'prioridade', 'entregavel', 'evidencia', 'lemb_quando', 'lemb_para', 'arquivada', 'criado_por', 'criado_em', 'atualizado_em'],
  Comentarios: ['id', 'tarefa', 'pessoa', 'texto', 'em'],
  Historico: ['em', 'pessoa', 'tarefa', 'acao'],
  Envios: ['chave', 'em'],
  Arquivos: ['id', 'projeto', 'pasta', 'nome', 'url', 'tam', 'mime', 'tarefa', 'por', 'em']
};

var PASTAS_PADRAO = ['Fotos e vídeos', 'Notas fiscais e recibos', 'Atas e documentos'];
var LIMITE_MB = 35; // acima disso, o envio vai direto pelo Drive

var STATUS = ['A fazer', 'Fazendo', 'Em revisão', 'Feito'];
var LEMB_QUANDO = { 'No dia': 0, '1 dia antes': 1, '3 dias antes': 3, '1 semana antes': 7, 'Sem lembrete': -1 };
var LEMB_PARA = ['Responsável', 'Responsável e apoio', 'Toda a equipe do projeto'];

/* ---------------- Web app ---------------- */

function doGet() {
  var eu = pessoaLogada_();
  if (!eu) {
    var email = Session.getActiveUser().getEmail() || 'não identificado';
    return HtmlService.createHtmlOutput(
      '<div style="font:16px/1.5 sans-serif;padding:32px;max-width:520px">' +
      '<h2>Sem acesso</h2><p>Este app é só para a equipe do Instituto Giranda.</p>' +
      '<p>Você entrou como <b>' + esc_(email) + '</b>. Entre com a sua conta @' + DOMINIO +
      ' ou peça para alguém da coordenação cadastrar você.</p></div>')
      .setTitle('Giranda Gestão');
  }
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Giranda Gestão')
    .setFaviconUrl(ICONE)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(nome) {
  return HtmlService.createHtmlOutputFromFile(nome).getContent();
}

/* ---------------- API chamada pela tela ---------------- */

function api_boot() {
  var eu = exigeLogin_();
  var pessoas = ler_('Pessoas').filter(function (p) { return p.ativo !== '0'; });
  var projetos = ler_('Projetos').filter(function (p) { return p.ativo === '1' && podeVerProjeto_(eu, p.id); });
  var ids = projetos.map(function (p) { return p.id; });
  var tarefas = ler_('Tarefas').filter(function (t) { return t.arquivada !== '1' && ids.indexOf(t.projeto) >= 0; });
  var arquivados = eu.perfil !== 'equipe' ? [] : ler_('Projetos').filter(function (p) { return p.ativo === '0'; })
    .map(function (p) { return { id: p.id, nome: p.nome, cor: p.cor, sigla: p.sigla, arquivado_em: p.arquivado_em }; });
  return {
    eu: eu.id,
    arquivados: arquivados,
    hoje: Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'),
    pessoas: pessoas.map(publicaPessoa_),
    projetos: projetos,
    tarefas: tarefas,
    status: STATUS,
    lembQuando: Object.keys(LEMB_QUANDO),
    lembPara: LEMB_PARA
  };
}

function api_salvarTarefa(dados) {
  var eu = exigeLogin_();
  return comTrava_(function () {
    var sh = aba_('Tarefas');
    var todas = ler_('Tarefas');
    var agora = carimbo_();
    var campos = ['projeto', 'etapa', 'macro', 'titulo', 'resp', 'apoio', 'inicio', 'fim', 'status', 'prioridade', 'entregavel', 'evidencia', 'lemb_quando', 'lemb_para'];
    limpaTarefa_(dados);

    if (!dados.id) {
      if (!podeVerProjeto_(eu, dados.projeto)) throw new Error('Você não tem acesso a esse projeto.');
      if (!dados.titulo) throw new Error('Dê um nome para a tarefa.');
      var nova = { id: novoId_('t'), status: 'A fazer', prioridade: 'Média', lemb_quando: '1 dia antes', lemb_para: 'Responsável e apoio', arquivada: '', criado_por: eu.id, criado_em: agora, atualizado_em: agora };
      campos.forEach(function (c) { if (dados[c] !== undefined && dados[c] !== '') nova[c] = dados[c]; });
      if (!nova.resp) nova.resp = eu.id;
      if (!nova.inicio) nova.inicio = nova.fim || hojeIso_();
      if (!nova.fim) nova.fim = nova.inicio;
      acrescenta_('Tarefas', nova);
      historico_(eu.id, nova.id, 'criou a tarefa');
      return nova;
    }

    var i = indice_(todas, dados.id);
    if (i < 0) throw new Error('Tarefa não encontrada.');
    var velha = todas[i];
    if (!podeEditarTarefa_(eu, velha)) throw new Error('Você só pode editar tarefas em que é responsável ou apoio.');
    if (dados.projeto && dados.projeto !== velha.projeto && !podeVerProjeto_(eu, dados.projeto)) throw new Error('Você não tem acesso a esse projeto.');
    var mudou = [];
    campos.forEach(function (c) {
      if (dados[c] === undefined || String(dados[c]) === String(velha[c])) return;
      mudou.push(descreveMudanca_(c, velha[c], dados[c]));
      velha[c] = dados[c];
    });
    if (dados.arquivada === '1' && velha.arquivada !== '1') { velha.arquivada = '1'; mudou.push('arquivou a tarefa'); }
    if (!mudou.length) return velha;
    velha.atualizado_em = agora;
    grava_(sh, i, velha, 'Tarefas');
    mudou.forEach(function (m) { historico_(eu.id, velha.id, m); });
    return velha;
  });
}

function api_detalhes(tarefaId) {
  var eu = exigeLogin_();
  var t = ler_('Tarefas').filter(function (x) { return x.id === tarefaId; })[0];
  if (!t || !podeVerProjeto_(eu, t.projeto)) throw new Error('Tarefa não encontrada.');
  return {
    comentarios: ler_('Comentarios').filter(function (c) { return c.tarefa === tarefaId; }),
    historico: ler_('Historico').filter(function (h) { return h.tarefa === tarefaId; }).reverse().slice(0, 30),
    arquivos: ler_('Arquivos').filter(function (a) { return a.tarefa === tarefaId; })
  };
}

function api_comentar(tarefaId, texto) {
  var eu = exigeLogin_();
  texto = String(texto || '').trim().slice(0, 2000);
  if (!texto) throw new Error('Comentário vazio.');
  var t = ler_('Tarefas').filter(function (x) { return x.id === tarefaId; })[0];
  if (!t || !podeVerProjeto_(eu, t.projeto)) throw new Error('Tarefa não encontrada.');
  var c = { id: novoId_('c'), tarefa: tarefaId, pessoa: eu.id, texto: texto, em: carimbo_() };
  acrescenta_('Comentarios', c);
  return api_detalhes(tarefaId);
}

/** Cria (sem id) ou edita (com id) um projeto. Só a equipe completa. */
function api_salvarProjeto(p) {
  var eu = exigeEquipe_();
  var nome = String(p.nome || '').trim().slice(0, 80);
  if (!nome) throw new Error('Dê um nome para o projeto.');
  var drive = String(p.drive || '').trim();
  if (drive && !/^https:\/\//.test(drive)) throw new Error('O link da pasta precisa começar com https://');
  var cores = { 'Terra': '#CA5117', 'Água': '#73A9C5', 'Fogo': '#FBBA00', 'Ar': '#8CAC66' };
  var elemento = cores[p.elemento] ? p.elemento : 'Terra';
  var cor = /^#[0-9a-fA-F]{6}$/.test(p.cor || '') ? p.cor : cores[elemento];
  return comTrava_(function () {
    var todos = ler_('Projetos');
    var proj;
    if (p.id) {
      var i = indice_(todos, p.id);
      if (i < 0 || todos[i].ativo === 'x') throw new Error('Projeto não encontrado.');
      proj = todos[i];
    } else {
      proj = { id: slug_(nome), ativo: '1', criado_por: eu.id, criado_em: carimbo_(), pasta: '' };
      while (todos.some(function (x) { return x.id === proj.id; })) proj.id = slug_(nome).slice(0, 26) + '-' + Math.floor(Math.random() * 900 + 100);
    }
    proj.nome = nome;
    proj.nome_longo = String(p.nome_longo || '').trim().slice(0, 300);
    proj.elemento = elemento;
    proj.cor = cor;
    proj.sigla = sigla_(nome);
    proj.periodo = String(p.periodo || '').trim().slice(0, 60);
    proj.descricao = String(p.descricao || '').slice(0, 5000);
    proj.drive = drive;
    if (p.id) grava_(aba_('Projetos'), indice_(todos, p.id), proj, 'Projetos');
    else { proj.pasta = criaPastaProjeto_(nome); acrescenta_('Projetos', proj); }
    if (Array.isArray(p.convidadas)) defineConvidadas_(proj.id, p.convidadas);
    return proj;
  });
}
function api_novoProjeto(p) { return api_salvarProjeto(p); } // nome antigo

function defineConvidadas_(projId, ids) {
  var sh = aba_('Pessoas');
  ler_('Pessoas').forEach(function (x, i) {
    if (x.perfil === 'equipe') return;
    var l = projetosDa_(x).filter(function (k) { return k !== projId; });
    if (ids.indexOf(x.id) >= 0) l.push(projId);
    var novo = l.join(',');
    if (novo !== x.projetos) { x.projetos = novo; grava_(sh, i, x, 'Pessoas'); }
  });
}

/** Arquivar esconde o projeto de todo mundo e guarda tudo. arquivar=false restaura. */
function api_arquivarProjeto(id, arquivar) {
  exigeEquipe_();
  return comTrava_(function () {
    var todos = ler_('Projetos'), i = indice_(todos, id);
    if (i < 0 || todos[i].ativo === 'x') throw new Error('Projeto não encontrado.');
    todos[i].ativo = arquivar ? '0' : '1';
    todos[i].arquivado_em = arquivar ? hojeIso_() : '';
    grava_(aba_('Projetos'), i, todos[i], 'Projetos');
    return api_boot();
  });
}

/** Só para projeto vazio (sem tarefas e sem arquivos). A linha fica na planilha marcada como excluída; a pasta vazia vai para a lixeira do Drive. */
function api_excluirProjeto(id) {
  exigeEquipe_();
  return comTrava_(function () {
    var todos = ler_('Projetos'), i = indice_(todos, id);
    if (i < 0 || todos[i].ativo === 'x') throw new Error('Projeto não encontrado.');
    if (ler_('Tarefas').some(function (t) { return t.projeto === id; })) throw new Error('Esse projeto tem tarefas. Ele pode ser arquivado, mas não excluído.');
    var pasta = pastaDoProjeto_(todos[i], false);
    if (pasta && contaArquivos_(pasta, 0) > 0) throw new Error('A pasta desse projeto tem arquivos. Ele pode ser arquivado, mas não excluído.');
    todos[i].ativo = 'x';
    todos[i].arquivado_em = hojeIso_();
    grava_(aba_('Projetos'), i, todos[i], 'Projetos');
    defineConvidadas_(id, []);
    if (pasta) try { pasta.setTrashed(true); } catch (e) { Logger.log(e); }
    return api_boot();
  });
}

/* ---------------- Arquivos do projeto (Drive) ---------------- */

/** Lista pastas e arquivos do projeto. pai '' = pasta principal do projeto. */
function api_arquivos(projetoId) {
  var eu = exigeLogin_();
  var proj = projetoVisivel_(eu, projetoId);
  var raiz = pastaDoProjeto_(proj, true);
  var reg = {};
  ler_('Arquivos').forEach(function (a) { reg[a.id] = a; });
  var itens = [];
  (function anda(f, pai, nivel) {
    if (nivel > 6) return;
    var it = f.getFolders();
    while (it.hasNext()) {
      var x = it.next();
      itens.push({ id: x.getId(), pai: pai, tipo: 'pasta', nome: x.getName() });
      anda(x, x.getId(), nivel + 1);
    }
    var fi = f.getFiles();
    while (fi.hasNext()) {
      var a = fi.next(), r = reg[a.getId()] || {};
      itens.push({ id: a.getId(), pai: pai, tipo: 'arquivo', nome: a.getName(), tam: a.getSize(), mime: a.getMimeType(),
        url: a.getUrl(), em: Utilities.formatDate(a.getDateCreated(), FUSO, 'yyyy-MM-dd'), por: r.por || '', tarefa: r.tarefa || '' });
    }
  })(raiz, '', 0);
  return { raiz: raiz.getUrl(), itens: itens };
}

function api_novaPasta(projetoId, paiId, nome) {
  var eu = exigeLogin_();
  nome = String(nome || '').trim().replace(/[\/\\]/g, '-').slice(0, 80);
  if (!nome) throw new Error('Dê um nome para a pasta.');
  var proj = projetoVisivel_(eu, projetoId);
  var pai = pastaDentro_(proj, paiId);
  if (pai.getFoldersByName(nome).hasNext()) throw new Error('Já existe uma pasta com esse nome aqui.');
  pai.createFolder(nome);
  return api_arquivos(projetoId);
}

/** o = { projeto, pasta, nome, mime, dados (base64), tarefa } */
function api_enviarArquivo(o) {
  var eu = exigeLogin_();
  var proj = projetoVisivel_(eu, o.projeto);
  var dados = String(o.dados || '');
  if (!dados) throw new Error('Arquivo vazio.');
  if (dados.length * 3 / 4 > LIMITE_MB * 1024 * 1024) throw new Error('Arquivo grande demais para o app. Use "Abrir no Drive" para enviar.');
  var t = null;
  if (o.tarefa) {
    t = ler_('Tarefas').filter(function (x) { return x.id === o.tarefa; })[0];
    if (!t || t.projeto !== proj.id) throw new Error('Tarefa não encontrada.');
    if (!podeEditarTarefa_(eu, t)) throw new Error('Você só pode anexar em tarefas em que é responsável ou apoio.');
  }
  var pasta = pastaDentro_(proj, o.pasta || '');
  var nome = String(o.nome || 'arquivo').replace(/[\/\\]/g, '-').slice(0, 120);
  var blob = Utilities.newBlob(Utilities.base64Decode(dados), String(o.mime || 'application/octet-stream'), nome);
  var f = pasta.createFile(blob);
  var reg = { id: f.getId(), projeto: proj.id, pasta: pasta.getId(), nome: nome, url: f.getUrl(), tam: String(f.getSize()),
    mime: f.getMimeType(), tarefa: t ? t.id : '', por: eu.id, em: carimbo_() };
  acrescenta_('Arquivos', reg);
  if (t) historico_(eu.id, t.id, 'anexou ' + nome);
  return { id: reg.id, pai: o.pasta || '', tipo: 'arquivo', nome: nome, tam: f.getSize(), mime: reg.mime, url: reg.url,
    em: hojeIso_(), por: eu.id, tarefa: reg.tarefa };
}

function projetoVisivel_(eu, id) {
  var proj = ler_('Projetos').filter(function (p) { return p.id === id && p.ativo === '1'; })[0];
  if (!proj || !podeVerProjeto_(eu, id)) throw new Error('Projeto não encontrado.');
  return proj;
}

/** Pasta do Drive do projeto. criar=true recria se tiver sumido. */
function pastaDoProjeto_(proj, criar) {
  var m = String(proj.pasta || '').match(/folders\/([\w-]+)/);
  if (m) { try { var f = DriveApp.getFolderById(m[1]); if (!f.isTrashed()) return f; } catch (e) { Logger.log(e); } }
  if (!criar) return null;
  return comTrava_(function () {
    var todos = ler_('Projetos'), i = indice_(todos, proj.id);
    todos[i].pasta = criaPastaProjeto_(proj.nome);
    grava_(aba_('Projetos'), i, todos[i], 'Projetos');
    return DriveApp.getFolderById(todos[i].pasta.match(/folders\/([\w-]+)/)[1]);
  });
}

/** Garante que a pasta pedida fica dentro da pasta do projeto. id '' = a própria pasta do projeto. */
function pastaDentro_(proj, id) {
  var raiz = pastaDoProjeto_(proj, true);
  if (!id || id === raiz.getId()) return raiz;
  var f;
  try { f = DriveApp.getFolderById(id); } catch (e) { throw new Error('Pasta não encontrada.'); }
  var x = f;
  for (var n = 0; n < 8; n++) {
    var ps = x.getParents();
    if (!ps.hasNext()) break;
    x = ps.next();
    if (x.getId() === raiz.getId()) return f;
  }
  throw new Error('Pasta não encontrada.');
}

function contaArquivos_(f, nivel) {
  var n = 0, fi = f.getFiles();
  while (fi.hasNext()) { fi.next(); n++; }
  if (nivel > 6) return n;
  var it = f.getFolders();
  while (it.hasNext()) n += contaArquivos_(it.next(), nivel + 1);
  return n;
}

/* ---------------- Equipe e acessos ---------------- */

function api_pessoas() {
  exigeEquipe_();
  return ler_('Pessoas').map(function (p) {
    var o = publicaPessoa_(p);
    o.email = p.email; o.ativo = p.ativo !== '0';
    return o;
  });
}

/** p = { id?, nome, email, papel, perfil, projetos[] } */
function api_salvarPessoa(p) {
  var eu = exigeEquipe_();
  var nome = String(p.nome || '').trim().slice(0, 60);
  var email = String(p.email || '').trim().toLowerCase();
  if (!nome) throw new Error('Escreva o nome.');
  if (!new RegExp('^[a-z0-9._%+-]+@' + DOMINIO.replace(/\./g, '\\.') + '$').test(email)) throw new Error('Use um e-mail @' + DOMINIO + '.');
  var perfil = p.perfil === 'equipe' ? 'equipe' : 'convidada';
  var ativos = ler_('Projetos').filter(function (x) { return x.ativo !== 'x'; }).map(function (x) { return x.id; });
  var projetos = (Array.isArray(p.projetos) ? p.projetos : []).filter(function (x) { return ativos.indexOf(x) >= 0; }).join(',');
  comTrava_(function () {
    var todas = ler_('Pessoas');
    if (todas.some(function (x) { return x.id !== p.id && String(x.email).toLowerCase() === email; })) throw new Error('Esse e-mail já está cadastrado.');
    if (p.id) {
      var i = indice_(todas, p.id);
      if (i < 0) throw new Error('Pessoa não encontrada.');
      if (p.id === eu.id && perfil !== 'equipe') throw new Error('Você não pode tirar o seu próprio acesso de equipe.');
      var x = todas[i];
      x.nome = nome; x.email = email; x.papel = String(p.papel || '').trim().slice(0, 60); x.perfil = perfil; x.projetos = projetos;
      grava_(aba_('Pessoas'), i, x, 'Pessoas');
    } else {
      var id = slug_(nome).slice(0, 20);
      while (todas.some(function (y) { return y.id === id; })) id = slug_(nome).slice(0, 16) + Math.floor(Math.random() * 900 + 100);
      acrescenta_('Pessoas', { id: id, email: email, nome: nome, papel: String(p.papel || '').trim().slice(0, 60), perfil: perfil, projetos: projetos,
        cor: '#cfe3ee', ativo: '1', lemb_diario: '1', lemb_semanal: '1', lemb_hora: '08:00' });
    }
  });
  return api_pessoas();
}

function api_ativarPessoa(id, ativo) {
  var eu = exigeEquipe_();
  if (id === eu.id) throw new Error('Você não pode desativar o seu próprio acesso.');
  comTrava_(function () {
    var todas = ler_('Pessoas'), i = indice_(todas, id);
    if (i < 0) throw new Error('Pessoa não encontrada.');
    todas[i].ativo = ativo ? '1' : '0';
    grava_(aba_('Pessoas'), i, todas[i], 'Pessoas');
  });
  return api_pessoas();
}

function api_perfil(prefs) {
  var eu = exigeLogin_();
  return comTrava_(function () {
    var todas = ler_('Pessoas');
    var i = indice_(todas, eu.id);
    var p = todas[i];
    if (prefs.cor && /^#[0-9a-fA-F]{6}$/.test(prefs.cor)) p.cor = prefs.cor;
    if (prefs.lemb_diario !== undefined) p.lemb_diario = prefs.lemb_diario ? '1' : '0';
    if (prefs.lemb_semanal !== undefined) p.lemb_semanal = prefs.lemb_semanal ? '1' : '0';
    if (prefs.lemb_hora && /^\d{2}:\d{2}$/.test(prefs.lemb_hora)) p.lemb_hora = prefs.lemb_hora;
    grava_(aba_('Pessoas'), i, p, 'Pessoas');
    return publicaPessoa_(p);
  });
}

/* ---------------- Permissões ---------------- */

function pessoaLogada_() {
  var email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (!email) return null;
  return ler_('Pessoas').filter(function (p) {
    return p.ativo !== '0' && String(p.email).toLowerCase() === email;
  })[0] || null;
}

function exigeLogin_() {
  var eu = pessoaLogada_();
  if (!eu) throw new Error('Sem acesso. Entre com a sua conta @' + DOMINIO + '.');
  return eu;
}

function exigeEquipe_() {
  var eu = exigeLogin_();
  if (eu.perfil !== 'equipe') throw new Error('Só a equipe completa pode fazer isso.');
  return eu;
}

function projetosDa_(p) {
  return String(p.projetos || '').split(',').map(function (s) { return s.trim(); }).filter(String);
}

function podeVerProjeto_(eu, projetoId) {
  return eu.perfil === 'equipe' || projetosDa_(eu).indexOf(projetoId) >= 0;
}

function podeEditarTarefa_(eu, t) {
  if (!podeVerProjeto_(eu, t.projeto)) return false;
  return eu.perfil === 'equipe' || t.resp === eu.id || t.apoio === eu.id;
}

function publicaPessoa_(p) {
  return { id: p.id, nome: p.nome, papel: p.papel, perfil: p.perfil, projetos: projetosDa_(p), cor: p.cor,
    lemb_diario: p.lemb_diario !== '0', lemb_semanal: p.lemb_semanal !== '0', lemb_hora: p.lemb_hora || '08:00' };
}

/* ---------------- Lembretes por e-mail ---------------- */

/** Roda de hora em hora (gatilho criado no setup). Cada pessoa recebe no máximo 1 e-mail por dia, na hora que escolheu. */
function lembretes() {
  var agora = new Date();
  var hora = Utilities.formatDate(agora, FUSO, 'HH');
  var hoje = hojeIso_();
  var diaSemana = Number(Utilities.formatDate(agora, FUSO, 'u')); // 1 = segunda
  var pessoas = ler_('Pessoas').filter(function (p) { return p.ativo !== '0' && p.email; });
  var projetos = ler_('Projetos');
  var vivos = projetos.filter(function (x) { return x.ativo === '1'; }).map(function (x) { return x.id; });
  var tarefas = ler_('Tarefas').filter(function (t) { return t.arquivada !== '1' && vivos.indexOf(t.projeto) >= 0; });
  var enviados = ler_('Envios').map(function (e) { return e.chave; });
  var url = ScriptApp.getService().getUrl();

  pessoas.forEach(function (p) {
    if (String(p.lemb_hora || '08:00').slice(0, 2) !== hora) return;
    var chave = p.id + '|' + hoje;
    if (enviados.indexOf(chave) >= 0) return;

    var minhas = tarefas.filter(function (t) { return t.status !== 'Feito' && podeVerProjeto_(p, t.projeto) && (t.resp === p.id || t.apoio === p.id); });
    var atrasadas = minhas.filter(function (t) { return t.fim < hoje; });
    var vencemHoje = minhas.filter(function (t) { return t.fim === hoje; });
    var avisos = tarefas.filter(function (t) { return t.status !== 'Feito' && podeVerProjeto_(p, t.projeto) && precisaAvisar_(t, p, hoje); });

    var blocos = [];
    if (p.lemb_diario !== '0') {
      if (vencemHoje.length) blocos.push(['Vence hoje', vencemHoje]);
      if (atrasadas.length) blocos.push(['Passaram do prazo', atrasadas]);
    }
    var avisosNovos = avisos.filter(function (t) { return vencemHoje.indexOf(t) < 0 && atrasadas.indexOf(t) < 0; });
    if (avisosNovos.length) blocos.push(['Lembretes', avisosNovos]);
    if (diaSemana === 1 && p.lemb_semanal !== '0') {
      var fimSemana = somaDias_(hoje, 6);
      var semana = minhas.filter(function (t) { return t.fim >= hoje && t.fim <= fimSemana && vencemHoje.indexOf(t) < 0; });
      if (semana.length) blocos.push(['Nos próximos 7 dias', semana]);
    }
    if (!blocos.length) return;

    var nomeProj = {};
    projetos.forEach(function (x) { nomeProj[x.id] = x.nome; });
    var html = '<div style="font:15px/1.5 Arial,sans-serif;color:#1a1a1a;max-width:560px">' +
      '<p>Bom dia, ' + esc_(p.nome) + '. Aqui está o que precisa do seu olhar hoje.</p>';
    blocos.forEach(function (b) {
      html += '<h3 style="margin:18px 0 6px">' + b[0] + '</h3><ul style="padding-left:18px;margin:0">';
      b[1].sort(function (a, c) { return a.fim < c.fim ? -1 : 1; }).forEach(function (t) {
        html += '<li style="margin-bottom:6px">' + esc_(t.titulo) + '<br><span style="color:#6b6357;font-size:13px">' +
          esc_(nomeProj[t.projeto] || '') + ' · prazo ' + dataBr_(t.fim) + '</span></li>';
      });
      html += '</ul>';
    });
    html += '<p style="margin-top:20px"><a href="' + url + '" style="background:#1a1a1a;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Abrir o app</a></p>' +
      '<p style="color:#6b6357;font-size:12px">Para mudar o horário ou desligar este e-mail, abra o app e vá em Perfil.</p></div>';

    var total = blocos.reduce(function (s, b) { return s + b[1].length; }, 0);
    MailApp.sendEmail({
      to: p.email,
      subject: 'Giranda: ' + total + ' tarefa' + (total > 1 ? 's' : '') + ' para hoje',
      htmlBody: html,
      name: 'Giranda Gestão'
    });
    acrescenta_('Envios', { chave: chave, em: carimbo_() });
  });
}

function precisaAvisar_(t, p, hoje) {
  var dias = LEMB_QUANDO[t.lemb_quando || '1 dia antes'];
  if (dias === undefined || dias < 0) return false;
  if (somaDias_(t.fim, -dias) !== hoje) return false;
  var para = t.lemb_para || 'Responsável e apoio';
  if (para === 'Toda a equipe do projeto') return true;
  if (para === 'Responsável') return t.resp === p.id;
  return t.resp === p.id || t.apoio === p.id || (t.apoio === 'todos');
}

/* ---------------- Instalação ---------------- */

/** Rode uma vez. Cria a planilha, a pasta de evidências, as pessoas, o projeto Sítio-Escola e o gatilho dos lembretes. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var ss;
  if (props.getProperty('PLANILHA')) {
    ss = SpreadsheetApp.openById(props.getProperty('PLANILHA'));
  } else {
    ss = SpreadsheetApp.create(NOME_PLANILHA);
    props.setProperty('PLANILHA', ss.getId());
  }
  Object.keys(COLS).forEach(function (nome) {
    var sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
    sh.getRange(1, 1, 1, COLS[nome].length).setValues([COLS[nome]]).setFontWeight('bold'); // também acrescenta colunas novas
    sh.setFrozenRows(1);
    sh.getRange(1, 1, Math.max(sh.getMaxRows(), 1), COLS[nome].length).setNumberFormat('@');
  });
  var padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && padrao.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(padrao); // aba vazia que o Google cria

  if (!ler_('Pessoas').length) {
    [
      ['glenda', 'glenda@' + DOMINIO, 'Glenda', 'Coordenação geral', 'equipe', '', '#CE727A'],
      ['padu', 'padu@' + DOMINIO, 'Padu', 'Coordenação de produção', 'equipe', '', '#BFE3DA'],
      ['joao', 'joaopedro@' + DOMINIO, 'João', 'Mutirões e oficinas', 'equipe', '', '#FBBA00'],
      ['nariene', '', 'Nariene', 'Comunicação', 'convidada', 'sitio', '#8CAC66'],
      ['vania', '', 'Vania', 'Acessibilidade', 'convidada', 'sitio', '#73A9C5']
    ].forEach(function (r) {
      acrescenta_('Pessoas', { id: r[0], email: r[1], nome: r[2], papel: r[3], perfil: r[4], projetos: r[5], cor: r[6],
        ativo: '1', lemb_diario: '1', lemb_semanal: '1', lemb_hora: '08:00' });
    });
  }

  if (!ler_('Projetos').some(function (p) { return p.id === 'sitio'; })) {
    acrescenta_('Projetos', {
      id: 'sitio', nome: 'Sítio-Escola Giranda',
      nome_longo: 'Manutenção e Adequação do Sítio-Escola Giranda: Saberes e Tecnologias Socioculturais em Roda',
      cor: '#CA5117', elemento: 'Terra', sigla: 'SE', periodo: 'Dez/2026 a Set/2027',
      pasta: criaPastaProjeto_('Sítio-Escola Giranda'), ativo: '1', criado_por: 'setup', criado_em: carimbo_()
    });
  }

  ScriptApp.getProjectTriggers().forEach(function (g) {
    if (g.getHandlerFunction() === 'lembretes') ScriptApp.deleteTrigger(g);
  });
  ScriptApp.newTrigger('lembretes').timeBased().everyHours(1).create();

  Logger.log('Planilha: ' + ss.getUrl());
  Logger.log('Pasta de evidências: ' + pastaRaiz_().getUrl());
  Logger.log('Pronto. Agora rode importarSitioEscola e depois publique o app.');
}

function criaPastaProjeto_(nome) {
  var raiz = pastaRaiz_();
  var it = raiz.getFoldersByName(nome);
  var f = it.hasNext() ? it.next() : raiz.createFolder(nome);
  PASTAS_PADRAO.forEach(function (n) { if (!f.getFoldersByName(n).hasNext()) f.createFolder(n); });
  return f.getUrl();
}

function pastaRaiz_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PASTA');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder(NOME_PASTA);
  try { f.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.EDIT); } catch (e) { Logger.log('Compartilhe a pasta com o domínio à mão: ' + e); }
  props.setProperty('PASTA', f.getId());
  return f;
}

/* ---------------- Planilha: leitura e escrita ---------------- */

var CACHE_ = {};

function planilha_() {
  if (!CACHE_.ss) {
    var id = PropertiesService.getScriptProperties().getProperty('PLANILHA');
    if (!id) throw new Error('Rode a função setup primeiro.');
    CACHE_.ss = SpreadsheetApp.openById(id);
  }
  return CACHE_.ss;
}

function aba_(nome) { return planilha_().getSheetByName(nome); }

function ler_(nome) {
  var sh = aba_(nome);
  var n = sh.getLastRow();
  if (n < 2) return [];
  var cols = COLS[nome];
  return sh.getRange(2, 1, n - 1, cols.length).getDisplayValues().map(function (r) {
    var o = {};
    cols.forEach(function (c, i) { o[c] = r[i]; });
    return o;
  }).filter(function (o) { return o[cols[0]] !== ''; });
}

function acrescenta_(nome, o) {
  aba_(nome).appendRow(COLS[nome].map(function (c) { return o[c] === undefined || o[c] === null ? '' : String(o[c]); }));
}

function grava_(sh, i, o, nome) {
  sh.getRange(i + 2, 1, 1, COLS[nome].length).setValues([COLS[nome].map(function (c) { return o[c] === undefined ? '' : String(o[c]); })]);
}

function indice_(lista, id) {
  for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return i;
  return -1;
}

function historico_(pessoa, tarefa, acao) {
  acrescenta_('Historico', { em: carimbo_(), pessoa: pessoa, tarefa: tarefa, acao: acao });
}

function comTrava_(fn) {
  var trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try { return fn(); } finally { trava.releaseLock(); }
}

/* ---------------- Utilidades ---------------- */

function limpaTarefa_(d) {
  ['titulo', 'etapa', 'macro', 'entregavel', 'evidencia'].forEach(function (c) {
    if (d[c] !== undefined) d[c] = String(d[c]).trim().slice(0, 1000);
  });
  ['inicio', 'fim'].forEach(function (c) {
    if (d[c] !== undefined && d[c] !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(d[c])) throw new Error('Data inválida.');
  });
  if (d.inicio && d.fim && d.fim < d.inicio) throw new Error('O prazo não pode ser antes do início.');
  if (d.status !== undefined && STATUS.indexOf(d.status) < 0) throw new Error('Status inválido.');
  if (d.lemb_quando !== undefined && LEMB_QUANDO[d.lemb_quando] === undefined) throw new Error('Lembrete inválido.');
  if (d.lemb_para !== undefined && LEMB_PARA.indexOf(d.lemb_para) < 0) throw new Error('Lembrete inválido.');
  if (d.evidencia && !/^https?:\/\//.test(d.evidencia)) throw new Error('A evidência precisa ser um link (começando com https://).');
}

function descreveMudanca_(c, de, para) {
  var nomes = { status: 'status', resp: 'responsável', apoio: 'apoio', inicio: 'início', fim: 'prazo', prioridade: 'prioridade', titulo: 'nome', evidencia: 'evidência', entregavel: 'entregável', lemb_quando: 'lembrete', lemb_para: 'quem recebe o lembrete', etapa: 'etapa', macro: 'macroatividade', projeto: 'projeto' };
  if (c === 'status') return 'mudou o status para ' + para;
  if (c === 'fim' || c === 'inicio') return 'mudou o ' + nomes[c] + ' para ' + dataBr_(para);
  if (c === 'evidencia') return 'atualizou a evidência';
  return 'mudou ' + (nomes[c] || c);
}

function novoId_(p) { return p + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function carimbo_() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd HH:mm'); }
function hojeIso_() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); }
function dataBr_(iso) { var p = String(iso).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : iso; }
function somaDias_(iso, n) {
  var p = iso.split('-').map(Number);
  var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.toISOString().slice(0, 10);
}
function slug_(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'projeto';
}
function sigla_(s) {
  return String(s).split(/[\s-]+/).filter(function (w) { return w.length > 2; }).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('') || 'P';
}
function esc_(s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
