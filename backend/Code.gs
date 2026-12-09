const ABAS = { projetos: 'Projetos', codigos: 'Codigos', avaliacoes: 'Avaliacoes', configuracao: 'Configuracao' };
const CABECALHOS = {
  Projetos: ['id', 'titulo', 'modalidade', 'area_tematica', 'data', 'inicio', 'fim', 'formato', 'local', 'fontes'],
  Codigos: ['hash_codigo', 'habilitado', 'criado_em', 'observacao'],
  Avaliacoes: ['id_requisicao', 'recibo', 'hash_codigo', 'id_projeto', 'c1', 'c2', 'c3', 'c4', 'nota_final', 'timestamp', 'estado'],
  Configuracao: ['chave', 'valor']
};

function planilha_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Propriedade SPREADSHEET_ID não configurada.');
  return SpreadsheetApp.openById(id);
}

function setupSheets() {
  return setupSheets_();
}

function setupSheets_() {
  const ss = planilha_();
  Object.keys(ABAS).forEach((chave) => {
    const nome = ABAS[chave];
    let sheet = ss.getSheetByName(nome);
    if (!sheet) sheet = ss.insertSheet(nome);
    if (sheet.getLastRow() === 0) sheet.appendRow(CABECALHOS[nome]);
  });
  const configuracao = ss.getSheetByName(ABAS.configuracao);
  const existentes = configuracao.getLastRow() > 1
    ? configuracao.getRange(2, 1, configuracao.getLastRow() - 1, 1).getValues().flat()
    : [];
  [['votacao_aberta', 'FALSE'], ['minimo_ranking', '5'], ['versao_catalogo', '1.0']]
    .forEach((linha) => { if (!existentes.includes(linha[0])) configuracao.appendRow(linha); });
  return 'Abas e configurações básicas verificadas.';
}

function importarProjetos() {
  return importarProjetos_();
}

function importarProjetos_() {
  const props = PropertiesService.getScriptProperties();
  const url = props.getProperty('CATALOGO_URL');
  if (!url || !/^https:\/\/raw\.githubusercontent\.com\/vitoria-az\/Avaliador-de-projetos\//.test(url)) {
    throw new Error('Configure CATALOGO_URL com o JSON público do repositório da equipe.');
  }
  const ss = planilha_();
  const sheet = ss.getSheetByName(ABAS.projetos);
  if (!sheet || sheet.getLastRow() < 1) throw new Error('Execute setupSheets_() primeiro.');
  if (sheet.getLastRow() > 1) throw new Error('A aba Projetos já contém dados. Faça backup antes de substituir.');
  const resposta = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (resposta.getResponseCode() !== 200) throw new Error('Não foi possível ler o catálogo público (HTTP ' + resposta.getResponseCode() + ').');
  const catalogo = JSON.parse(resposta.getContentText('UTF-8'));
  const projetos = catalogo.projetos;
  if (!Array.isArray(projetos) || projetos.length !== 46 ||
      projetos.filter((p) => p.modalidade === 'Mostra Nacional').length !== 24 ||
      projetos.filter((p) => p.modalidade === 'Mostra de Extensão').length !== 22) {
    throw new Error('Catálogo incompatível. Esperados 46 projetos (24 NAC + 22 EXT).');
  }
  const ids = new Set();
  const linhas = projetos.map((p) => {
    if (!p.id || !p.titulo || ids.has(p.id) || !Array.isArray(p.fontes) || !p.fontes.length) {
      throw new Error('Registro inválido ou ID duplicado: ' + String(p.id || 'sem ID'));
    }
    ids.add(p.id);
    return [p.id, p.titulo, p.modalidade, p.area_tematica, p.data, p.inicio, p.fim, p.formato, p.local, JSON.stringify(p.fontes)];
  });
  sheet.getRange(2, 1, linhas.length, CABECALHOS.Projetos.length).setValues(linhas);
  const config = ss.getSheetByName(ABAS.configuracao);
  const rows = config.getDataRange().getValues();
  const i = rows.findIndex((r) => r[0] === 'versao_catalogo');
  if (i > 0) config.getRange(i + 1, 2).setValue(catalogo.schema || '1.0');
  return 'Importados ' + linhas.length + ' projetos.';
}

function sha256_(texto) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8)
    .map((byte) => (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, '0')).join('');
}

function hashTokenParaCadastro_(token) {
  const valor = String(token || '').trim();
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(valor)) {
    throw new Error('Use um código aleatório base64url com pelo menos 32 caracteres.');
  }
  return sha256_(valor);
}

function cadastrarCodigo(token) {
  const hash = hashTokenParaCadastro_(token);
  const sheet = planilha_().getSheetByName(ABAS.codigos);
  const existe = sheet.getDataRange().getValues().slice(1).some((row) => String(row[0]) === hash);
  if (existe) throw new Error('Este código já está cadastrado.');
  sheet.appendRow([hash, true, new Date(), '']);
  SpreadsheetApp.flush();
  return 'Código cadastrado. Apenas o hash foi armazenado.';
}

function configuracao_() {
  const values = planilha_().getSheetByName(ABAS.configuracao).getDataRange().getValues();
  return Object.fromEntries(values.slice(1).filter((row) => row[0]).map((row) => [String(row[0]), String(row[1])]));
}

function jsonSeguro_(valor) {
  return JSON.stringify(String(valor == null ? '' : valor))
    .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function doGet(e) {
  const pagina = e && e.parameter && e.parameter.page === 'ranking' ? 'ranking' : 'avaliar';
  const projetoId = e && e.parameter ? String(e.parameter.id || '') : '';
  const template = HtmlService.createTemplateFromFile('Index');
  template.paginaInicial = pagina;
  template.projetoInicial = projetoId;
  return template.evaluate()
    .setTitle('Universo IF Avalia')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getProjetoPublico(id) {
  const sheet = planilha_().getSheetByName(ABAS.projetos);
  const ultimaLinha = sheet.getLastRow();
  if (ultimaLinha < 2) return null;
  // Lê apenas as nove colunas utilizadas na ficha pública.
  const rows = sheet.getRange(2, 1, ultimaLinha - 1, 9).getValues();
  const row = rows.find((item) => String(item[0]) === String(id));
  if (!row) return null;
  return {
    id: String(row[0]), titulo: String(row[1]), modalidade: String(row[2]),
    area_tematica: String(row[3]), data: String(row[4]), inicio: String(row[5]),
    fim: String(row[6]), formato: String(row[7]), local: String(row[8])
  };
}

function limitarTaxa_(hash) {
  const cache = CacheService.getScriptCache();
  const agora = Number(cache.get('limite_global') || 0);
  if (agora >= 600) throw new Error('Muitas solicitações neste momento. Aguarde um minuto e tente novamente.');
  cache.put('limite_global', String(agora + 1), 60);
  const chave = 'limite_' + hash;
  const tentativas = Number(cache.get(chave) || 0);
  if (tentativas >= 30) throw new Error('Limite de tentativas deste código atingido. Aguarde alguns minutos.');
  cache.put(chave, String(tentativas + 1), 600);
}


function calcularNotaAritmetica_(notas) {
  if (!Array.isArray(notas) || notas.length !== 4 ||
      notas.some((nota) => !Number.isInteger(Number(nota)) || Number(nota) < 1 || Number(nota) > 5)) {
    throw new Error('Informe quatro notas inteiras entre 1 e 5.');
  }
  // Média aritmética simples: cada um dos quatro critérios tem o mesmo peso.
  const soma = notas.reduce((total, nota) => total + Number(nota), 0);
  return Math.round((soma / 4) * 100) / 100;
}

// Execute manualmente uma vez, após atualizar o Apps Script, para migrar
// a coluna nota_final de avaliações antigas usando as quatro notas originais.
function recalcularNotasHistoricas() {
  const sheet = planilha_().getSheetByName(ABAS.avaliacoes);
  const ultimaLinha = sheet.getLastRow();
  if (ultimaLinha < 2) return 'Nenhuma avaliação registrada para atualizar.';

  const dados = sheet.getRange(2, 1, ultimaLinha - 1, CABECALHOS.Avaliacoes.length).getValues();
  let atualizadas = 0;
  let ignoradas = 0;
  const valores = dados.map((row) => {
    if (String(row[10]) !== 'VALIDO') return [row[8]];
    const notas = row.slice(4, 8).map(Number);
    if (notas.length !== 4 || notas.some((nota) => !Number.isInteger(nota) || nota < 1 || nota > 5)) {
      ignoradas += 1;
      return [row[8]];
    }
    atualizadas += 1;
    return [calcularNotaAritmetica_(notas)];
  });

  sheet.getRange(2, 9, valores.length, 1).setValues(valores);
  SpreadsheetApp.flush();
  CacheService.getScriptCache().remove('ranking_publico_media_v2');
  return atualizadas + ' notas atualizadas; ' + ignoradas + ' registros válidos ignorados por dados incompletos.';
}

function submitVote(payload) {
  const p = payload || {};
  const requestId = String(p.id_requisicao || '');
  const token = String(p.codigo || '').trim();
  const projetoId = String(p.id_projeto || '');
  const notas = p.notas;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    throw new Error('Identificador de solicitação inválido.');
  }
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error('Código de participação inválido.');
  if (!/^((NAC-0(0[1-9]|1[0-9]|2[0-4]))|(EXT-0(0[1-9]|1[0-9]|2[0-2])))$/.test(projetoId)) {
    throw new Error('ID de projeto inválido.');
  }
  if (!Array.isArray(notas) || notas.length !== 4 || notas.some((n) => !Number.isInteger(n) || n < 1 || n > 5)) {
    throw new Error('Informe quatro notas inteiras entre 1 e 5.');
  }
  const hash = sha256_(token);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = planilha_();
    const sheetProjetos = ss.getSheetByName(ABAS.projetos);
    const sheetCodigos = ss.getSheetByName(ABAS.codigos);
    const sheetAvaliacoes = ss.getSheetByName(ABAS.avaliacoes);
    const ultimaLinhaVotos = sheetAvaliacoes.getLastRow();
    // A verificação de duplicidade só precisa das colunas A:D, não da linha inteira.
    const votos = ultimaLinhaVotos >= 2
      ? sheetAvaliacoes.getRange(2, 1, ultimaLinhaVotos - 1, 4).getValues()
      : [];

    const mesmaRequisicao = votos.find((row) => String(row[0]) === requestId);
    if (mesmaRequisicao) {
      if (String(mesmaRequisicao[2]) === hash && String(mesmaRequisicao[3]) === projetoId) {
        return { ok: true, recibo: String(mesmaRequisicao[1]), repetido: true };
      }
      throw new Error('Este identificador de solicitação já foi utilizado.');
    }

    limitarTaxa_(hash);
    const config = configuracao_();
    if (String(config.votacao_aberta || '').trim().toUpperCase() !== 'TRUE') throw new Error('A avaliação está fechada no momento.');
    const ultimaLinhaProjetos = sheetProjetos.getLastRow();
    const projetoExiste = ultimaLinhaProjetos >= 2 &&
      sheetProjetos.getRange(2, 1, ultimaLinhaProjetos - 1, 1).getValues()
        .some((row) => String(row[0]) === projetoId);
    if (!projetoExiste) throw new Error('Projeto não encontrado no catálogo.');
    const ultimaLinhaCodigos = sheetCodigos.getLastRow();
    const codigoAtivo = ultimaLinhaCodigos >= 2 &&
      sheetCodigos.getRange(2, 1, ultimaLinhaCodigos - 1, 2).getValues()
        .some((row) => String(row[0]) === hash && String(row[1]).toUpperCase() === 'TRUE');
    if (!codigoAtivo) throw new Error('Código não autorizado ou desabilitado.');
    const duplicado = votos.some((row) => String(row[2]) === hash && String(row[3]) === projetoId);
    if (duplicado) throw new Error('Este código já avaliou este projeto.');
    const notaFinal = calcularNotaAritmetica_(notas);
    const recibo = 'UIA-' + Utilities.getUuid().replace(/-/g, '').slice(0, 16).toUpperCase();
    sheetAvaliacoes.appendRow([requestId, recibo, hash, projetoId, notas[0], notas[1], notas[2], notas[3], notaFinal, new Date(), 'VALIDO']);
    // Invalida o cache após gravar o voto: o próximo acesso ao ranking
    // recalcula os dados diretamente da planilha e não reutiliza médias antigas.
    CacheService.getScriptCache().remove('ranking_publico_media_v2');
    return { ok: true, recibo: recibo, repetido: false, nota_final: notaFinal };
  } finally {
    lock.releaseLock();
  }
}

function getPublicRanking() {
  const cache = CacheService.getScriptCache();
  const salvo = cache.get('ranking_publico_media_v2');
  if (salvo) return JSON.parse(salvo);
  const ss = planilha_();
  const config = configuracao_();
  const minimo = Math.max(1, Number(config.minimo_ranking) || 5);
  const sheetProjetos = ss.getSheetByName(ABAS.projetos);
  const ultimaLinhaProjetos = sheetProjetos.getLastRow();
  const projetos = ultimaLinhaProjetos >= 2
    ? sheetProjetos.getRange(2, 1, ultimaLinhaProjetos - 1, 3).getValues().filter((row) => row[0])
    : [];
  const sheetAvaliacoes = ss.getSheetByName(ABAS.avaliacoes);
  const ultimaLinhaAvaliacoes = sheetAvaliacoes.getLastRow();
  // Uma leitura contínua D:K traz projeto, quatro notas, data e status.
  // Isso reduz chamadas ao serviço da planilha durante a montagem inicial.
  const registros = ultimaLinhaAvaliacoes >= 2
    ? sheetAvaliacoes.getRange(2, 4, ultimaLinhaAvaliacoes - 1, 8).getValues()
    : [];
  const agregados = {};
  registros.forEach((row) => {
    if (String(row[7]) !== 'VALIDO') return;
    const notas = row.slice(1, 5).map(Number);
    if (notas.length !== 4 || notas.some((nota) => !Number.isInteger(nota) || nota < 1 || nota > 5)) return;
    const id = String(row[0]);
    if (!agregados[id]) agregados[id] = { quantidade: 0, soma: 0, criterios: [0, 0, 0, 0], atualizado: null };
    const item = agregados[id];
    item.quantidade += 1;
    item.soma += calcularNotaAritmetica_(notas);
    for (let i = 0; i < 4; i += 1) item.criterios[i] += notas[i];
    const timestamp = new Date(row[6]);
    if (!item.atualizado || timestamp > item.atualizado) item.atualizado = timestamp;
  });
  const dados = projetos.map((row) => {
    const item = agregados[String(row[0])] || { quantidade: 0, soma: 0, criterios: [0, 0, 0, 0], atualizado: null };
    return {
      id_projeto: String(row[0]), titulo: String(row[1]), modalidade: String(row[2]),
      quantidade: item.quantidade,
      media_final: item.quantidade ? Math.round(item.soma / item.quantidade * 100) / 100 : null,
      medias_criterios: item.quantidade ? item.criterios.map((n) => Math.round(n / item.quantidade * 100) / 100) : [null, null, null, null],
      atualizado_em: item.atualizado ? item.atualizado.toISOString() : null,
      minimo: minimo
    };
  });
  const resposta = { atualizado_em: new Date().toISOString(), minimo: minimo, dados: dados };
  // Cache de 2 minutos; avaliações novas invalidam o cache imediatamente.
  cache.put('ranking_publico_media_v2', JSON.stringify(resposta), 120);
  return resposta;
}

/**
 * Atualiza o ranking já cacheado em memória do Apps Script após um voto.
 * A expiração curta continua garantindo que edições manuais no Sheets sejam
 * refletidas automaticamente, mesmo quando não passam por submitVote.
 */
function atualizarCacheRankingAposVoto_(projetoId, notas, notaFinal) {
  const cache = CacheService.getScriptCache();
  const chave = 'ranking_publico_media_v2';
  const salvo = cache.get(chave);
  if (!salvo) return;
  try {
    const resposta = JSON.parse(salvo);
    const projeto = (resposta.dados || []).find((item) => String(item.id_projeto) === String(projetoId));
    if (!projeto) return;
    const anterior = Number(projeto.quantidade) || 0;
    const novaQuantidade = anterior + 1;
    projeto.media_final = Math.round((((Number(projeto.media_final) || 0) * anterior + notaFinal) / novaQuantidade) * 100) / 100;
    projeto.medias_criterios = notas.map((nota, index) => {
      const mediaAnterior = Number((projeto.medias_criterios || [])[index]) || 0;
      return Math.round(((mediaAnterior * anterior + Number(nota)) / novaQuantidade) * 100) / 100;
    });
    projeto.quantidade = novaQuantidade;
    projeto.atualizado_em = new Date().toISOString();
    resposta.atualizado_em = projeto.atualizado_em;
    cache.put(chave, JSON.stringify(resposta), 120);
  } catch (erro) {
    // Cache inválido não deve impedir o registro de uma avaliação.
    cache.remove(chave);
  }
}
