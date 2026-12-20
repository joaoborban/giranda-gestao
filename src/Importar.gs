/**
 * Importa as 61 tarefas da planilha "Cronograma e Tarefas - Sítio-Escola Giranda".
 * Rode uma vez, depois do setup. Se rodar de novo, não duplica: pula quem já foi importado.
 */
function importarSitioEscola() {
  var ja = ler_('Tarefas').filter(function (t) { return t.projeto === 'sitio'; }).map(function (t) { return t.titulo; });
  var agora = carimbo_(), n = 0;
  TAREFAS_SITIO.forEach(function (r) {
    if (ja.indexOf(r[2]) >= 0) return;
    acrescenta_('Tarefas', {
      id: novoId_('t'), projeto: 'sitio', etapa: r[0], macro: r[1], titulo: r[2], resp: r[3], apoio: r[4],
      inicio: r[5], fim: r[6], status: 'A fazer', prioridade: r[7], entregavel: r[8], evidencia: '',
      lemb_quando: '1 dia antes', lemb_para: 'Responsável e apoio', arquivada: '', criado_por: 'importação', criado_em: agora, atualizado_em: agora
    });
    n++;
  });
  Logger.log(n + ' tarefas importadas.');
}

/* etapa, macroatividade, tarefa, responsável, apoio, início, prazo, prioridade, entregável */
var TAREFAS_SITIO = [
  ["Pré-Produção", "Organização da infraestrutura", "Início das obras: vistoria técnica inicial, limpeza e preparação da área do Sítio-Escola", "padu", "joao", "2026-12-21", "2026-12-27", "Alta", "Vistoria e área preparada"],
  ["Pré-Produção", "Implantação de rota acessível", "Avaliação presencial inicial e marcação do traçado da rota acessível", "vania", "padu", "2026-12-21", "2026-12-27", "Alta", "Traçado marcado"],
  ["Pré-Produção", "Adequação de banheiro", "Levantamento técnico de medidas e itens obrigatórios para o banheiro PCD", "vania", "padu", "2026-12-21", "2026-12-27", "Alta", "Lista técnica de itens PCD"],
  ["Pré-Produção", "Aquisição de materiais", "Cotação e compra do primeiro lote de materiais de obra e adequação", "padu", "glenda", "2026-12-21", "2026-12-27", "Alta", "Orçamentos e notas fiscais"],
  ["Pré-Produção", "Planejamento do projeto", "Reunião de kickoff e alinhamento do cronograma semanal com toda a equipe", "glenda", "todos", "2026-12-21", "2026-12-27", "Alta", "Ata de kickoff"],
  ["Pré-Produção", "Registro Audiovisual", "Captação de fotos e vídeos do estado inicial (\"antes\") e início das obras", "glenda", "padu", "2026-12-21", "2026-12-27", "Média", "Pasta de registros iniciais"],
  ["Pré-Produção", "Organização da infraestrutura", "Execução da base/nivelamento da área principal e acompanhamento de obra", "padu", "joao", "2026-12-28", "2027-01-03", "Alta", "Registro fotográfico da base"],
  ["Pré-Produção", "Aquisição de materiais", "Compra e recebimento de materiais hidráulicos, elétricos e de acessibilidade", "padu", "glenda", "2026-12-28", "2027-01-03", "Alta", "Notas fiscais e conferência"],
  ["Pré-Produção", "Planejamento do projeto", "Fechamento do calendário detalhado de oficinas e mutirões (Fev a Jul/2027)", "glenda", "joao", "2026-12-28", "2027-01-03", "Alta", "Calendário fechado"],
  ["Pré-Produção", "Criação de peças gráficas e material digital", "Definição do conceito visual e briefing das peças de divulgação das obras e oficinas", "nariene", "glenda", "2026-12-28", "2027-01-03", "Média", "Briefing aprovado"],
  ["Pré-Produção", "Implantação de rota acessível", "Execução da pavimentação/rampas da rota acessível", "padu", "vania", "2027-01-04", "2027-01-10", "Alta", "Rampas executadas"],
  ["Pré-Produção", "Adequação de banheiro", "Instalação de barras de apoio, louças e ajustes de acessibilidade no banheiro PCD", "padu", "vania", "2027-01-04", "2027-01-10", "Alta", "Banheiro PCD instalado"],
  ["Pré-Produção", "Capacitação da equipe", "Encontro de formação em acessibilidade e acolhimento para a equipe do projeto", "vania", "glenda", "2027-01-04", "2027-01-10", "Alta", "Lista de presença da formação"],
  ["Pré-Produção", "Criação de peças gráficas e material digital", "Produção dos layouts de cartazes, cards para redes sociais e templates digitais", "nariene", "glenda", "2027-01-04", "2027-01-10", "Média", "Artes digitais finalizadas"],
  ["Pré-Produção", "Registro Audiovisual", "Registro do andamento das obras (rota acessível e banheiro PCD)", "glenda", "nariene", "2027-01-04", "2027-01-10", "Média", "Fotos e vídeos de obra"],
  ["Pré-Produção", "Organização da infraestrutura", "Acabamentos das obras, revisão elétrica/hidráulica e organização de ferramentas", "padu", "joao", "2027-01-11", "2027-01-17", "Alta", "Checklist de acabamento"],
  ["Pré-Produção", "Capacitação da equipe", "Alinhamento metodológico das oficinas e protocolos de segurança/acolhimento", "joao", "glenda", "2027-01-11", "2027-01-17", "Alta", "Protocolo pedagógico"],
  ["Pré-Produção", "Impressão de Cartazes de Divulgação", "Revisão final das artes, fechamento de arquivo e envio para gráfica", "nariene", "padu", "2027-01-11", "2027-01-17", "Média", "Arquivo enviado à gráfica"],
  ["Pré-Produção", "Aquisição de materiais", "Compra de insumos pedagógicos e materiais para as oficinas e mutirões", "padu", "joao", "2027-01-11", "2027-01-17", "Alta", "Materiais pedagógicos adquiridos"],
  ["Pré-Produção", "Implantação de rota acessível", "Vistoria técnica e validação final da rota acessível e banheiro PCD", "vania", "glenda", "2027-01-18", "2027-01-24", "Alta", "Laudo/parecer de acessibilidade"],
  ["Pré-Produção", "Impulsionamento e divulgação online", "Configuração de campanha, calendário de posts e início do impulsionamento online", "nariene", "glenda", "2027-01-18", "2027-01-24", "Alta", "Campanha ativa"],
  ["Pré-Produção", "Impressão de Cartazes de Divulgação", "Retirada dos cartazes impressos e distribuição em pontos estratégicos de Maricá", "padu", "nariene", "2027-01-18", "2027-01-24", "Média", "Fotos dos pontos de distribuição"],
  ["Pré-Produção", "Divulgação das oficinas", "Disparo de release para imprensa local e divulgação comunitária das inscrições", "nariene", "joao", "2027-01-18", "2027-01-24", "Alta", "Release enviado e inscrições abertas"],
  ["Pré-Produção", "Planejamento do projeto", "Checklist final de pré-produção e confirmação de inscritos nas primeiras oficinas", "glenda", "padu", "2027-01-25", "2027-01-31", "Alta", "Lista de inscritos confirmada"],
  ["Pré-Produção", "Organização da infraestrutura", "Limpeza final pós-obra e montagem do espaço para início das atividades", "padu", "joao", "2027-01-25", "2027-01-31", "Alta", "Espaço pronto para uso"],
  ["Pré-Produção", "Divulgação das oficinas", "Reforço de divulgação online e confirmação com participantes/escolas parceiras", "nariene", "joao", "2027-01-25", "2027-01-31", "Média", "Confirmação de parceiros"],
  ["Pré-Produção", "Registro Audiovisual", "Captação de fotos/vídeos do espaço pronto pós-obra (\"depois\")", "glenda", "padu", "2027-01-25", "2027-01-31", "Média", "Registro comparativo \"depois\""],
  ["Produção/Execução", "Oficinas", "Ciclo 1 (Fev): Realização das oficinas previstas no mês + lista de presença", "joao", "padu", "2027-02-01", "2027-02-07", "Alta", "Listas de presença assinadas"],
  ["Produção/Execução", "Mutirões", "Ciclo 1 (Fev): Mobilização e realização do mutirão mensal", "joao", "glenda", "2027-02-08", "2027-02-14", "Alta", "Registro do mutirão"],
  ["Produção/Execução", "Registro Audiovisual", "Cobertura audiovisual e fotográfica das oficinas e mutirão de fevereiro", "glenda", "nariene", "2027-02-15", "2027-02-21", "Média", "Arquivos brutos de Fev"],
  ["Produção/Execução", "Confraternização e reinauguração", "Planejamento inicial e alinhamento de logística da reinauguração do Sítio-Escola", "padu", "glenda", "2027-02-22", "2027-02-28", "Média", "Escopo inicial do evento"],
  ["Produção/Execução", "Oficinas", "Ciclo 2 (Mar): Realização das oficinas previstas no mês + lista de presença", "joao", "padu", "2027-03-01", "2027-03-07", "Alta", "Listas de presença assinadas"],
  ["Produção/Execução", "Mutirões", "Ciclo 2 (Mar): Realização do mutirão mensal e manutenção do espaço", "joao", "padu", "2027-03-08", "2027-03-14", "Alta", "Registro do mutirão"],
  ["Produção/Execução", "Registro Audiovisual", "Cobertura audiovisual e organização bruta dos arquivos de março", "glenda", "nariene", "2027-03-15", "2027-03-21", "Média", "Arquivos brutos de Mar"],
  ["Produção/Execução", "Planejamento do projeto", "Reunião mensal de monitoramento de metas e avaliação parcial (acessibilidade e público)", "glenda", "vania", "2027-03-22", "2027-03-28", "Média", "Ata de monitoramento"],
  ["Produção/Execução", "Oficinas", "Ciclo 3 (Abr): Realização das oficinas previstas no mês + lista de presença", "joao", "padu", "2027-03-29", "2027-04-04", "Alta", "Listas de presença assinadas"],
  ["Produção/Execução", "Mutirões", "Ciclo 3 (Abr): Realização do mutirão mensal no Sítio-Escola", "joao", "glenda", "2027-04-05", "2027-04-11", "Alta", "Registro do mutirão"],
  ["Produção/Execução", "Registro Audiovisual", "Cobertura audiovisual e atualização de galeria de fotos de abril", "glenda", "nariene", "2027-04-12", "2027-04-18", "Média", "Galeria de abril atualizada"],
  ["Produção/Execução", "Divulgação das oficinas", "Balanço de comunicação do 1º trimestre de execução e reforço de divulgação", "nariene", "glenda", "2027-04-19", "2027-04-25", "Média", "Relatório de alcance"],
  ["Produção/Execução", "Oficinas", "Ciclo 4 (Mai): Realização das oficinas previstas no mês + lista de presença", "joao", "padu", "2027-04-26", "2027-05-02", "Alta", "Listas de presença assinadas"],
  ["Produção/Execução", "Mutirões", "Ciclo 4 (Mai): Realização do mutirão mensal no Sítio-Escola", "joao", "padu", "2027-05-03", "2027-05-09", "Alta", "Registro do mutirão"],
  ["Produção/Execução", "Registro Audiovisual", "Cobertura audiovisual das oficinas e mutirão de maio", "glenda", "nariene", "2027-05-10", "2027-05-16", "Média", "Arquivos brutos de Mai"],
  ["Produção/Execução", "Confraternização e reinauguração", "Definição de data, programação cultural e convidados da reinauguração", "glenda", "nariene", "2027-05-17", "2027-05-23", "Média", "Programação definida"],
  ["Produção/Execução", "Oficinas", "Ciclo 5 (Jun): Realização das oficinas previstas no mês + lista de presença", "joao", "padu", "2027-05-31", "2027-06-06", "Alta", "Listas de presença assinadas"],
  ["Produção/Execução", "Mutirões", "Ciclo 5 (Jun): Realização do mutirão mensal e preparação para reta final", "joao", "glenda", "2027-06-07", "2027-06-13", "Alta", "Registro do mutirão"],
  ["Produção/Execução", "Registro Audiovisual", "Cobertura audiovisual e entrevistas curtas com participantes", "glenda", "nariene", "2027-06-14", "2027-06-20", "Média", "Entrevistas gravadas"],
  ["Produção/Execução", "Organização dos registros do processo", "Consolidação parcial de listas de presença, notas fiscais e fotos (Fev–Jun)", "padu", "glenda", "2027-06-21", "2027-06-27", "Alta", "Pasta consolidada Fev–Jun"],
  ["Produção/Execução", "Oficinas", "Ciclo 6 (Jul): Último ciclo de oficinas + coleta de feedbacks finais", "joao", "padu", "2027-06-28", "2027-07-04", "Alta", "Listas e feedbacks finais"],
  ["Produção/Execução", "Mutirões", "Ciclo 6 (Jul): Último mutirão preparatório para a reinauguração", "joao", "padu", "2027-07-05", "2027-07-11", "Alta", "Espaço preparado para evento"],
  ["Produção/Execução", "Registro Audiovisual", "Cobertura audiovisual de encerramento das oficinas e depoimentos", "glenda", "nariene", "2027-07-12", "2027-07-18", "Alta", "Depoimentos finais captados"],
  ["Produção/Execução", "Confraternização e reinauguração", "Divulgação oficial, envio de convites e confirmação de fornecedores da reinauguração", "nariene", "padu", "2027-07-19", "2027-07-25", "Alta", "Convites enviados e fornecedores OK"],
  ["Produção/Execução", "Confraternização e reinauguração", "Revisão final de acessibilidade e logística para o evento de reinauguração", "vania", "padu", "2027-07-26", "2027-08-01", "Alta", "Checklist de acessibilidade OK"],
  ["Pós-Produção", "Confraternização e reinauguração", "Realização do evento de Confraternização e Reinauguração do Sítio-Escola revitalizado", "padu", "todos", "2027-08-02", "2027-08-08", "Alta", "Evento realizado e registrado"],
  ["Pós-Produção", "Edição do material audiovisual", "Decupagem e primeiro corte do vídeo de registro do projeto", "glenda", "padu", "2027-08-09", "2027-08-15", "Alta", "Primeiro corte do vídeo"],
  ["Pós-Produção", "Emissão dos certificados das oficinas", "Conferência das listas de presença e emissão dos certificados", "padu", "joao", "2027-08-09", "2027-08-15", "Alta", "Certificados emitidos"],
  ["Pós-Produção", "Legendagem do vídeo", "Revisão de acessibilidade e inserção de legendas (CC) no vídeo", "vania", "glenda", "2027-08-16", "2027-08-22", "Alta", "Arquivo de legendas (CC)"],
  ["Pós-Produção", "Organização dos registros do processo", "Organização final de fotos, clippings de imprensa e evidências em pastas", "nariene", "padu", "2027-08-23", "2027-08-29", "Alta", "Acervo organizado"],
  ["Pós-Produção", "Edição do material audiovisual", "Ajustes finais, exportação e entrega da versão definitiva do vídeo legendado", "glenda", "vania", "2027-08-30", "2027-09-05", "Alta", "Vídeo final exportado"],
  ["Pós-Produção", "Prestação de Contas", "Conferência final de notas fiscais, comprovantes e conciliação financeira", "padu", "glenda", "2027-09-06", "2027-09-12", "Alta", "Planilha financeira conciliada"],
  ["Pós-Produção", "Elaboração do Relatório Final", "Redação do Relatório Final de Execução com métricas, fotos e resultados", "glenda", "nariene", "2027-09-13", "2027-09-19", "Alta", "Minuta do Relatório Final"],
  ["Pós-Produção", "Envio de Relatórios de Execução", "Revisão final e envio oficial do Relatório Final e Prestação de Contas ao órgão/edital", "glenda", "padu", "2027-09-20", "2027-09-30", "Alta", "Protocolo de envio oficial"]
];
