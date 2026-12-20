const vm=require('vm'),fs=require('fs'),assert=require('assert');
const ctx={console,Date,Math,JSON,String,Number,Object,Array,Error,Buffer,RegExp};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of['test/mocks.js','src/Code.gs','src/Importar.gs'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
const run=c=>vm.runInContext(c,ctx);
run('setup();importarSitioEscola();importarSitioEscola()');
assert.equal(run("ler_('Tarefas').length"),61,'61 tarefas, sem duplicar');
assert.equal(run("__SS.getSheetByName('Página1')"),null);
let b=run('api_boot()');assert.equal(b.eu,'glenda');assert.equal(b.tarefas.length,61);
// convidada sem email cadastrado não entra
run("__EMAIL='nariene@institutogiranda.com.br'");
assert.throws(()=>run('api_boot()'),/Sem acesso/);
// cadastra email da Nariene e cria projeto escondido
run("var ps=ler_('Pessoas');var i=indice_(ps,'nariene');ps[i].email='nariene@institutogiranda.com.br';grava_(aba_('Pessoas'),i,ps[i],'Pessoas')");
run("__EMAIL='glenda@institutogiranda.com.br'");
const np=run("api_novoProjeto({nome:'Roda de Saberes',elemento:'Água'})");assert.equal(np.id,'roda-de-saberes');assert.equal(np.cor,'#73A9C5');
const tn=run("api_salvarTarefa({projeto:'roda-de-saberes',titulo:'Secreta',inicio:'2027-01-10',fim:'2027-01-12'})");
run("__EMAIL='nariene@institutogiranda.com.br'");
b=run('api_boot()');assert.equal(b.projetos.length,1);assert.ok(b.tarefas.every(t=>t.projeto==='sitio'));
assert.throws(()=>run(`api_detalhes('${tn.id}')`),/não encontrada/);
assert.throws(()=>run("api_novoProjeto({nome:'x'})"),/Só a equipe/);
const dela=b.tarefas.find(t=>t.resp==='nariene'),outra=b.tarefas.find(t=>t.resp!=='nariene'&&t.apoio!=='nariene');
const r=run(`api_salvarTarefa({id:'${dela.id}',status:'Fazendo'})`);assert.equal(r.status,'Fazendo');
assert.throws(()=>run(`api_salvarTarefa({id:'${outra.id}',status:'Feito'})`),/só pode editar/);
assert.throws(()=>run(`api_salvarTarefa({id:'${dela.id}',evidencia:'javascript:alert(1)'})`),/link/);
assert.throws(()=>run(`api_salvarTarefa({id:'${dela.id}',status:'Qualquer'})`),/Status/);
assert.throws(()=>run(`api_salvarTarefa({id:'${dela.id}',projeto:'roda-de-saberes'})`),/acesso/);
const d=run(`api_comentar('${dela.id}','Feito o rascunho')`);assert.equal(d.comentarios.length,1);assert.ok(d.historico.some(h=>/Fazendo/.test(h.acao)));
const pf=run("api_perfil({cor:'#123456',lemb_hora:'09:00'})");assert.equal(pf.cor,'#123456');
// lembretes: 2026-12-21 08h, glenda tem tarefas que vencem dia 27 (aviso 1 dia antes = 26)
run("__NOW=new Date(2026,11,26,8,5)");run('lembretes()');
let mails=run('__MAIL');assert.ok(mails.length>=1,'mandou email');assert.ok(mails.every(m=>/@institutogiranda/.test(m.to)));
const n1=mails.length;run('lembretes()');assert.equal(run('__MAIL').length,n1,'não duplica no mesmo dia');
assert.ok(!mails.some(m=>m.to.startsWith('nariene')),'nariene escolheu 9h');
run("__NOW=new Date(2026,11,26,9,5)");run('lembretes()');assert.ok(run('__MAIL').some(m=>m.to.startsWith('nariene')));

// ---------- v1.1: projetos, arquivos, equipe ----------
run("__EMAIL='glenda@institutogiranda.com.br'");
let arq=run("api_arquivos('sitio')");
assert.deepEqual(arq.itens.filter(x=>x.tipo==='pasta'&&!x.pai).map(x=>x.nome),['Fotos e vídeos','Notas fiscais e recibos','Atas e documentos']);
const notas=arq.itens.find(x=>x.nome==='Notas fiscais e recibos');
arq=run(`api_novaPasta('sitio','${notas.id}','Janeiro')`);const jan=arq.itens.find(x=>x.nome==='Janeiro');assert.equal(jan.pai,notas.id);
assert.throws(()=>run(`api_novaPasta('sitio','${notas.id}','Janeiro')`),/Já existe/);
const t0=run("ler_('Tarefas')[3]");
const up=run(`api_enviarArquivo({projeto:'sitio',pasta:'${jan.id}',nome:'NF 01.pdf',mime:'application/pdf',dados:'${Buffer.from('ola mundo').toString('base64')}',tarefa:'${t0.id}'})`);
assert.equal(up.tarefa,t0.id);assert.equal(up.tam,9);
const det=run(`api_detalhes('${t0.id}')`);assert.equal(det.arquivos.length,1);assert.ok(det.historico.some(h=>/anexou NF 01/.test(h.acao)));
arq=run("api_arquivos('sitio')");assert.ok(arq.itens.some(x=>x.nome==='NF 01.pdf'&&x.pai===jan.id&&x.por==='glenda'));
// pasta de outro projeto não serve
const rodaPasta=run("api_arquivos('roda-de-saberes')").itens[0];
assert.throws(()=>run(`api_novaPasta('sitio','${rodaPasta.id}','x')`),/não encontrada/);
assert.throws(()=>run(`api_enviarArquivo({projeto:'sitio',pasta:'',nome:'g',dados:'${'A'.repeat(50*1024*1024)}'})`),/grande demais/);
// editar projeto + convidadas
let pj=run("api_salvarProjeto({id:'roda-de-saberes',nome:'Roda de Saberes 2027',elemento:'Água',cor:'#BFE3DA',descricao:'Edital: https://x.org',drive:'https://drive.google.com/drive/folders/abc',convidadas:['vania']})");
assert.equal(pj.cor,'#BFE3DA');assert.equal(pj.descricao,'Edital: https://x.org');
assert.deepEqual(run("projetosDa_(ler_('Pessoas').find(p=>p.id==='vania'))").sort(),['roda-de-saberes','sitio']);
assert.throws(()=>run("api_salvarProjeto({id:'roda-de-saberes',nome:'x',drive:'javascript:1'})"),/https/);
// convidada: vê arquivos do sitio, não de outro; não edita projeto
run("__EMAIL='nariene@institutogiranda.com.br'");
assert.ok(run("api_arquivos('sitio')").itens.length>3);
assert.throws(()=>run("api_arquivos('roda-de-saberes')"),/não encontrado/);
assert.throws(()=>run("api_salvarProjeto({id:'sitio',nome:'x'})"),/equipe/);
assert.throws(()=>run("api_pessoas()"),/equipe/);
assert.throws(()=>run(`api_enviarArquivo({projeto:'sitio',pasta:'',nome:'a.txt',dados:'YQ==',tarefa:'${outra.id}'})`),/só pode anexar/);
run("__EMAIL='glenda@institutogiranda.com.br'");
// arquivar / restaurar / excluir
b=run("api_arquivarProjeto('roda-de-saberes',true)");assert.ok(!b.projetos.some(p=>p.id==='roda-de-saberes'));assert.equal(b.arquivados.length,1);
assert.throws(()=>run("api_arquivos('roda-de-saberes')"),/não encontrado/);
b=run("api_arquivarProjeto('roda-de-saberes',false)");assert.ok(b.projetos.some(p=>p.id==='roda-de-saberes'));
assert.throws(()=>run("api_excluirProjeto('roda-de-saberes')"),/tem tarefas/);
const vazio=run("api_salvarProjeto({nome:'Teste vazio'})");
run(`api_enviarArquivo({projeto:'${vazio.id}',pasta:'',nome:'a.txt',dados:'YQ=='})`);
assert.throws(()=>run(`api_excluirProjeto('${vazio.id}')`),/tem arquivos/);
const vazio2=run("api_salvarProjeto({nome:'Teste vazio 2'})");
b=run(`api_excluirProjeto('${vazio2.id}')`);assert.ok(!b.projetos.some(p=>p.id===vazio2.id));assert.ok(!b.arquivados.some(p=>p.id===vazio2.id));
assert.equal(run(`ler_('Projetos').find(p=>p.id==='${vazio2.id}').ativo`),'x','linha fica guardada');
// equipe
let ps=run("api_salvarPessoa({nome:'Ana Lima',email:'Ana@institutogiranda.com.br',papel:'Produção',perfil:'convidada',projetos:['sitio','nao-existe']})");
const ana=ps.find(p=>p.nome==='Ana Lima');assert.equal(ana.email,'ana@institutogiranda.com.br');assert.deepEqual(ana.projetos,['sitio']);
assert.throws(()=>run("api_salvarPessoa({nome:'X',email:'x@gmail.com'})"),/@institutogiranda/);
assert.throws(()=>run("api_salvarPessoa({nome:'Y',email:'ana@institutogiranda.com.br'})"),/já está/);
assert.throws(()=>run("api_ativarPessoa('glenda',false)"),/próprio/);
ps=run(`api_ativarPessoa('${ana.id}',false)`);assert.equal(ps.find(p=>p.id===ana.id).ativo,false);
run("__EMAIL='ana@institutogiranda.com.br'");assert.throws(()=>run('api_boot()'),/Sem acesso/);
run("__EMAIL='glenda@institutogiranda.com.br'");run(`api_ativarPessoa('${ana.id}',true)`);
run("__EMAIL='ana@institutogiranda.com.br'");assert.deepEqual(run('api_boot()').projetos.map(p=>p.id),['sitio']);
run("__EMAIL='glenda@institutogiranda.com.br'");
console.log('OK — e-mails enviados:',run('__MAIL').map(m=>m.to+' | '+m.subject).join('\n  '));
