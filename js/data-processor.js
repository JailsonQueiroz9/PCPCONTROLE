/**
 * Processamento, Consolidação e Ordenação dos Dados da API
 */

function rebuildAllData() {
  const passesSelectorFilter = (apoioVal, modeloVal) => {
    if (!selectedApoioModeloFilter || selectedApoioModeloFilter.size === 0) return true;
    const aKey = `APOIO::${String(apoioVal || '').trim().toUpperCase()}`;
    const mKey = `MODELO::${String(modeloVal || '').trim().toUpperCase()}`;
    return selectedApoioModeloFilter.has(aKey) || selectedApoioModeloFilter.has(mKey);
  };

  // Lê o texto de busca isolado de cada aba individualmente
  const queryApoio = String(tabSearchQueries.apoio || '').trim().toLowerCase();
  const queryCorte = String(tabSearchQueries.corte || '').trim().toLowerCase();
  const querySerig = String(tabSearchQueries.serigrafia || '').trim().toLowerCase();
  const queryRetorno = String(tabSearchQueries.retorno || '').trim().toLowerCase();
  const queryPlanoCorte = String(tabSearchQueries.planoCorte || '').trim().toLowerCase();
  const queryEntregaMes = String(tabSearchQueries.entregaMes || '').trim().toLowerCase();

  const giroByModelo = new Map();
  const giroOpsPorModelo = new Set();
  const kanbanProgByModelo = new Map();
  const kanbanCostByModelo = new Map();
  const supermercadoByModelo = new Map();
  const supOpsPorModelo = new Set();
  const giroApoioByModelo = new Map();
  const giroApoioOpsPorModelo = new Set();

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];
    const modKey = String(item.MODELO || item.NOME_PRODUTO || '').trim().toUpperCase();
    if (!modKey) continue;

    const opId = String(item.ORDEM || item.ORDEM_PRO || item.ORDEM_PRODUCAO || item.NUM_ORDEM || item.OP || '').trim();

    const giroVal = getSerigGiro(item);
    if (giroVal > 0) {
      const uniqueKey = opId ? `${modKey}|||${opId}|||${giroVal}` : `${modKey}|||ROW_${i}`;
      if (!giroOpsPorModelo.has(uniqueKey)) {
        giroOpsPorModelo.add(uniqueKey);
        giroByModelo.set(modKey, (giroByModelo.get(modKey) || 0) + giroVal);
      }
    }

    const kProg = getKanbanCostProg(item);
    if (kProg > 0) {
      kanbanProgByModelo.set(modKey, (kanbanProgByModelo.get(modKey) || 0) + kProg);
    }

    const kCost = getKanbanCostAbast(item);
    if (kCost > 0) {
      kanbanCostByModelo.set(modKey, (kanbanCostByModelo.get(modKey) || 0) + kCost);
    }

    const supVal = getSupermercado(item);
    if (supVal > 0) {
      const uniqueSupKey = opId ? `${modKey}|||${opId}|||${supVal}` : `${modKey}|||SUP_${i}`;
      if (!supOpsPorModelo.has(uniqueSupKey)) {
        supOpsPorModelo.add(uniqueSupKey);
        supermercadoByModelo.set(modKey, (supermercadoByModelo.get(modKey) || 0) + supVal);
      }
    }

    const giroAVal = getValorApoioComFallback(item);
    if (giroAVal > 0) {
      const uniqueGiroAKey = opId ? `${modKey}|||${opId}|||${giroAVal}` : `${modKey}|||GA_${i}`;
      if (!giroApoioOpsPorModelo.has(uniqueGiroAKey)) {
        giroApoioOpsPorModelo.add(uniqueGiroAKey);
        giroApoioByModelo.set(modKey, (giroApoioByModelo.get(modKey) || 0) + giroAVal);
      }
    }
  }

  ['apoio', 'corte', 'serigrafia', 'retorno', 'planoCorte', 'entregaMes'].forEach(tab => {
    const dSet = new Set();
    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      if (tab === 'corte' && !isValidCorteRecord(item)) continue;
      if (tab === 'serigrafia') {
        const serig = String(item.LINHA_SERIGRAFIA_ALMOX || '').trim().toUpperCase();
        if (!serig || serig === 'N. SERIG' || serig === 'N.SERIG' || serig === 'SEM SERIGRAFIA' || serig === 'SEM SERIG' || serig === '---') continue;
        if (getSerigQty(item) <= 0) continue;
      }
      const dk = (tab === 'entregaMes')
        ? getStrictCleanDate(item.DT_EMBARQUE || item.DATA_EMBARQUE || item.EMBARQUE)
        : extractItemDate(item, tab);
      if (dk) dSet.add(dk);
    }

    const sorted = Array.from(dSet).sort((a, b) => parseDateToNumber(a) - parseDateToNumber(b));
    tabDateFilters[tab].allDates = sorted;

    if (tabDateFilters[tab].start && !sorted.includes(tabDateFilters[tab].start)) tabDateFilters[tab].start = "";
    if (tabDateFilters[tab].end && !sorted.includes(tabDateFilters[tab].end)) tabDateFilters[tab].end = "";

    const nStart = tabDateFilters[tab].start ? parseDateToNumber(tabDateFilters[tab].start) : 0;
    const nEnd = tabDateFilters[tab].end ? parseDateToNumber(tabDateFilters[tab].end) : 99999999;

    let validSubset = sorted.filter(d => {
      const num = parseDateToNumber(d);
      return num >= nStart && num <= nEnd;
    });
    if (validSubset.length === 0 && sorted.length > 0) {
      validSubset = [...sorted];
      tabDateFilters[tab].start = "";
      tabDateFilters[tab].end = "";
    }
    tabDateFilters[tab].sortedDates = validSubset;
  });

  updateTopBarPeriodDisplay();

  // 1. APOIO ALMOX
  const apoioStart = tabDateFilters.apoio.start ? parseDateToNumber(tabDateFilters.apoio.start) : 0;
  const apoioEnd = tabDateFilters.apoio.end ? parseDateToNumber(tabDateFilters.apoio.end) : 99999999;
  const mapApoio = new Map();

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];
    const dateKey = extractItemDate(item, 'apoio');
    const qty = getItemQty(item);
    if (!dateKey || qty <= 0) continue;
    const dNum = parseDateToNumber(dateKey);
    if (dNum < apoioStart || dNum > apoioEnd) continue;

    const apoio = getLinhaApoioAlmox(item) || 'SEM ALMOX';
    const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();
    const pessApoio = getPessApoio(item);
    const freq = item.FREQ !== undefined && item.FREQ !== null ? String(item.FREQ) : '0';
    const serigrafia = String(item.LINHA_SERIGRAFIA_ALMOX || '---').trim();
    const pintores = item.PINTORES_FINAL || item.PINTORES || '0';
    const costura = String(item.LINHA_COSTURA_ || item.LINHA_COSTURA || '---').trim();
    const pessCos = item['PESS_COS.'] !== undefined && item['PESS_COS.'] !== null ? String(item['PESS_COS.']) : '0';
    const maqProg = getMaqProg(item);
    const montagem = String(item.LINHA_MONTAGEM || '---').trim();
    const pessMont = item['PESS_MONT.'] !== undefined && item['PESS_MONT.'] !== null ? String(item['PESS_MONT.']) : '0';
    const sola = String(item.SOLA || '').trim();
    const familia = String(item['FAMÍLIA_'] || item.FAMILIA || 'ENSACADO').trim();

    if (queryApoio) {
      const match = apoio.toLowerCase().includes(queryApoio) || modelo.toLowerCase().includes(queryApoio) ||
        serigrafia.toLowerCase().includes(queryApoio) || costura.toLowerCase().includes(queryApoio) ||
        familia.toLowerCase().includes(queryApoio);
      if (!match) continue;
    }

    const rowKey = `${apoio}|||${modelo}`;
    let entry = mapApoio.get(rowKey);
    if (!entry) {
      const modUpper = modelo.toUpperCase();
      entry = {
        apoio, modelo, pessApoio, freq, serigrafia, pintores,
        costura, pessCos, maqProg, montagem, pessMont, sola, familia,
        serigGiro: giroByModelo.get(modUpper) || 0,
        kanbanProg: kanbanProgByModelo.get(modUpper) || 0,
        kanbanCost: kanbanCostByModelo.get(modUpper) || 0,
        supermercado: supermercadoByModelo.get(modUpper) || 0,
        giroApoio: giroApoioByModelo.get(modUpper) || 0,
        totalVolume: 0,
        dates: Object.create(null),
        recordsByDate: Object.create(null)
      };
      mapApoio.set(rowKey, entry);
    }
    entry.dates[dateKey] = (entry.dates[dateKey] || 0) + qty;
    entry.totalVolume += qty;

    if (!entry.recordsByDate[dateKey]) entry.recordsByDate[dateKey] = [];
    entry.recordsByDate[dateKey].push(item);
  }
  dataApoio = Array.from(mapApoio.values());

  // 2. CORTE
  const corteStart = tabDateFilters.corte.start ? parseDateToNumber(tabDateFilters.corte.start) : 0;
  const corteEnd = tabDateFilters.corte.end ? parseDateToNumber(tabDateFilters.corte.end) : 99999999;
  const mapCorte = new Map();

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];
    if (!isValidCorteRecord(item)) continue;
    const dateKey = extractItemDate(item, 'corte');
    if (!dateKey) continue;

    const dNum = parseDateToNumber(dateKey);
    if (dNum < corteStart || dNum > corteEnd) continue;

    const rawApoio = getLinhaApoioAlmox(item);
    if (!rawApoio || rawApoio === '---' || rawApoio.toUpperCase() === 'N/A') continue;

    const cAuto = parseNumericValue(item.CORTE_AUTO);
    const cManual = parseNumericValue(item.CORTE_MANUAL);
    const saldoCorte = getSaldoCorte(item);
    const totalCorte = saldoCorte > 0 ? saldoCorte : (cAuto + cManual);

    const apoio = rawApoio;
    const serig = String(item.LINHA_SERIGRAFIA_ALMOX || 'SEM SERIG').trim();
    const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();
    const status = String(item.STATUS_CORTE || item.STATUS_DA_OPERAÇÃO || 'EM GIRO').trim();

    if (queryCorte) {
      const match = apoio.toLowerCase().includes(queryCorte) || modelo.toLowerCase().includes(queryCorte) ||
        serig.toLowerCase().includes(queryCorte) || status.toLowerCase().includes(queryCorte);
      if (!match) continue;
    }

    const rowKey = `${apoio}|||${serig}|||${modelo}`;
    let entry = mapCorte.get(rowKey);
    if (!entry) {
      entry = {
        apoio, serig, modelo, status,
        totalAuto: 0, totalManual: 0, totalVolume: 0, totalSaldoCorte: 0,
        dates: Object.create(null),
        recordsByDate: Object.create(null)
      };
      mapCorte.set(rowKey, entry);
    }
    if (!entry.dates[dateKey]) entry.dates[dateKey] = { auto: 0, manual: 0, total: 0, saldoCorte: 0 };
    entry.dates[dateKey].auto += cAuto;
    entry.dates[dateKey].manual += cManual;
    entry.dates[dateKey].total += totalCorte;
    entry.dates[dateKey].saldoCorte += saldoCorte;

    entry.totalAuto += cAuto;
    entry.totalManual += cManual;
    entry.totalVolume += totalCorte;
    entry.totalSaldoCorte += saldoCorte;

    if (!entry.recordsByDate[dateKey]) entry.recordsByDate[dateKey] = [];
    entry.recordsByDate[dateKey].push(item);
  }
  dataCorte = Array.from(mapCorte.values());

  // 3. SERIGRAFIA
  const serigStart = tabDateFilters.serigrafia.start ? parseDateToNumber(tabDateFilters.serigrafia.start) : 0;
  const serigEnd = tabDateFilters.serigrafia.end ? parseDateToNumber(tabDateFilters.serigrafia.end) : 99999999;
  const mapSerig = new Map();

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];
    const dateKey = extractItemDate(item, 'serigrafia');
    const qty = getSerigQty(item);
    if (!dateKey || qty <= 0) continue;

    const dNum = parseDateToNumber(dateKey);
    if (dNum < serigStart || dNum > serigEnd) continue;

    const serigrafia = String(item.LINHA_SERIGRAFIA_ALMOX || '').trim();
    const serigNorm = serigrafia.toUpperCase();

    if (!serigrafia || serigNorm === 'N. SERIG' || serigNorm === 'N.SERIG' || serigNorm === 'SEM SERIGRAFIA' || serigNorm === 'SEM SERIG' || serigNorm === '---') {
      continue;
    }

    const apoio = getLinhaApoioAlmox(item) || 'SEM ALMOX';
    const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();
    const pintores = item.PINTORES_FINAL || item.PINTORES || '0';
    const costura = String(item.LINHA_COSTURA_ || item.LINHA_COSTURA || '---').trim();
    const pessCos = item['PESS_COS.'] !== undefined && item['PESS_COS.'] !== null ? String(item['PESS_COS.']) : '0';
    const maqProg = getMaqProg(item);
    const freq = item.FREQ !== undefined && item.FREQ !== null ? String(item.FREQ) : '0';
    const montagem = String(item.LINHA_MONTAGEM || '---').trim();
    const pessMont = item['PESS_MONT.'] !== undefined && item['PESS_MONT.'] !== null ? String(item['PESS_MONT.']) : '0';
    const cor = item.COR || item.DESC_COR || 'Cor padrão';

    if (querySerig) {
      const match = serigrafia.toLowerCase().includes(querySerig) || modelo.toLowerCase().includes(querySerig) ||
        apoio.toLowerCase().includes(querySerig) || cor.toLowerCase().includes(querySerig);
      if (!match) continue;
    }

    const pessApoio = getPessApoio(item);

    const rowKey = `${serigrafia}|||${apoio}|||${modelo}`;
    let entry = mapSerig.get(rowKey);
    if (!entry) {
      const modUpper = modelo.toUpperCase();
      entry = {
        serigrafia, apoio, modelo, pessApoio, pintores, cor,
        costura, pessCos, maqProg, freq, montagem, pessMont,
        sola: String(item.SOLA || '').trim(),
        familia: String(item['FAMÍLIA_'] || item.FAMILIA || 'ENSACADO').trim(),
        serigGiro: giroByModelo.get(modUpper) || 0,
        kanbanProg: kanbanProgByModelo.get(modUpper) || 0,
        kanbanCost: kanbanCostByModelo.get(modUpper) || 0,
        supermercado: supermercadoByModelo.get(modUpper) || 0,
        giroApoio: giroApoioByModelo.get(modUpper) || 0,
        totalVolume: 0,
        dates: Object.create(null),
        recordsByDate: Object.create(null)
      };
      mapSerig.set(rowKey, entry);
    }
    entry.dates[dateKey] = (entry.dates[dateKey] || 0) + qty;
    entry.totalVolume += qty;

    if (!entry.recordsByDate[dateKey]) entry.recordsByDate[dateKey] = [];
    entry.recordsByDate[dateKey].push(item);
  }
  dataSerigrafia = Array.from(mapSerig.values());

  // 4. RETORNO
  const retStart = tabDateFilters.retorno.start ? parseDateToNumber(tabDateFilters.retorno.start) : 0;
  const retEnd = tabDateFilters.retorno.end ? parseDateToNumber(tabDateFilters.retorno.end) : 99999999;
  const mapRetorno = new Map();

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];
    const dateKey = extractItemDate(item, 'retorno');
    const qty = getItemQty(item);
    if (!dateKey || qty <= 0) continue;
    const dNum = parseDateToNumber(dateKey);
    if (dNum < retStart || dNum > retEnd) continue;

    const apoio = getLinhaApoioAlmox(item) || 'SEM ALMOX';
    const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();
    const pessApoio = getPessApoio(item);
    const freq = item.FREQ !== undefined && item.FREQ !== null ? String(item.FREQ) : '0';
    const serigrafia = String(item.LINHA_SERIGRAFIA_ALMOX || '---').trim();
    const pintores = item.PINTORES_FINAL || item.PINTORES || '0';
    const costura = String(item.LINHA_COSTURA_ || item.LINHA_COSTURA || '---').trim();
    const pessCos = item['PESS_COS.'] !== undefined && item['PESS_COS.'] !== null ? String(item['PESS_COS.']) : '0';
    const maqProg = getMaqProg(item);
    const montagem = String(item.LINHA_MONTAGEM || '---').trim();
    const pessMont = item['PESS_MONT.'] !== undefined && item['PESS_MONT.'] !== null ? String(item['PESS_MONT.']) : '0';
    const sola = String(item.SOLA || '').trim();
    const familia = String(item['FAMÍLIA_'] || item.FAMILIA || 'ENSACADO').trim();
    const tipoOrigem = getTipoRetorno(item);

    if (queryRetorno) {
      const match = apoio.toLowerCase().includes(queryRetorno) || modelo.toLowerCase().includes(queryRetorno) ||
        serigrafia.toLowerCase().includes(queryRetorno) || costura.toLowerCase().includes(queryRetorno) ||
        familia.toLowerCase().includes(queryRetorno) || tipoOrigem.toLowerCase().includes(queryRetorno);
      if (!match) continue;
    }

    const rowKey = `${apoio}|||${modelo}|||${tipoOrigem}`;
    let entry = mapRetorno.get(rowKey);
    if (!entry) {
      const modUpper = modelo.toUpperCase();
      entry = {
        apoio, modelo, pessApoio, freq, serigrafia, pintores,
        costura, pessCos, maqProg, montagem, pessMont, sola, familia,
        tipoOrigem,
        serigGiro: giroByModelo.get(modUpper) || 0,
        kanbanProg: kanbanProgByModelo.get(modUpper) || 0,
        kanbanCost: kanbanCostByModelo.get(modUpper) || 0,
        supermercado: supermercadoByModelo.get(modUpper) || 0,
        giroApoio: giroApoioByModelo.get(modUpper) || 0,
        totalVolume: 0,
        dates: Object.create(null),
        recordsByDate: Object.create(null)
      };
      mapRetorno.set(rowKey, entry);
    }
    entry.dates[dateKey] = (entry.dates[dateKey] || 0) + qty;
    entry.totalVolume += qty;

    if (!entry.recordsByDate[dateKey]) entry.recordsByDate[dateKey] = [];
    entry.recordsByDate[dateKey].push(item);
  }
  dataRetorno = Array.from(mapRetorno.values());

  // 5. PLANO DE CORTE (Matriz Consolidada Completa com Apoio + Programação + Follow)
  const pcStart = tabDateFilters.planoCorte.start ? parseDateToNumber(tabDateFilters.planoCorte.start) : 0;
  const pcEnd = tabDateFilters.planoCorte.end ? parseDateToNumber(tabDateFilters.planoCorte.end) : 99999999;
  const listPlanoCorte = [];

  const giroByModeloPc = new Map();
  const supByModeloPc = new Map();
  const giroApoioByModeloPc = new Map();
  const kCostByModeloPc = new Map();

  for (let i = 0; i < rawApiRecords.length; i++) {
    const it = rawApiRecords[i];
    const mKey = String(it.MODELO || it.NOME_PRODUTO || '').trim().toUpperCase();
    if (!mKey) continue;
    giroByModeloPc.set(mKey, (giroByModeloPc.get(mKey) || 0) + getSerigGiro(it));
    supByModeloPc.set(mKey, (supByModeloPc.get(mKey) || 0) + getSupermercado(it));
    giroApoioByModeloPc.set(mKey, (giroApoioByModeloPc.get(mKey) || 0) + getValorApoioComFallback(it));
    kCostByModeloPc.set(mKey, (kCostByModeloPc.get(mKey) || 0) + getKanbanCostAbast(it));
  }

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];

    const apoio = getLinhaApoioAlmox(item) || String(item.LINHA_APOIO_HEIJUNKA_ || 'SEM ALMOX').trim();
    const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();

    // Aplica o filtro da Caixa Seletora APENAS na aba Plano de Corte
    if (!passesSelectorFilter(apoio, modelo)) continue;

    const modUpper = modelo.toUpperCase();

    const pessApoio = getPessApoio(item);
    const freq = item.FREQ !== undefined && item.FREQ !== null && String(item.FREQ).trim() !== '' ? String(item.FREQ).trim() : '0';
    const supermercado = supByModeloPc.get(modUpper) || getSupermercado(item);
    const giroApoio = giroApoioByModeloPc.get(modUpper) || getValorApoioComFallback(item);
    const serigrafia = String(item.LINHA_SERIGRAFIA_ALMOX || '---').trim();
    const serigGiro = giroByModeloPc.get(modUpper) || getSerigGiro(item);
    const costura = String(item.LINHA_COSTURA_ || item.LINHA_COSTURA || '---').trim();
    const kanbanCost = kCostByModeloPc.get(modUpper) || getKanbanCostAbast(item);
    const maqProg = getMaqProg(item);
    const montagem = String(item.LINHA_MONTAGEM || '---').trim();
    const sola = String(item.SOLA || item.SOLADO || '').trim();
    const familia = String(item['FAMÍLIA_'] || item.FAMILIA || 'ENSACADO').trim();

    const semanaOriginal = String(item.SEMANA_ORIGINAL || item.SEM_ORIGINAL || '---').trim();
    const dtEmbarqueRaw = item.DT_EMBARQUE || item.DATA_EMBARQUE || item.EMBARQUE || '';
    const dtEmbarque = getStrictCleanDate(dtEmbarqueRaw) || String(dtEmbarqueRaw || '---').trim();
    const semanaProducao = String(item.SEMANA || item.SEMANA_PRODUCAO || item.SEM || '---').trim();
    const nomeProduto = String(item.NOME_PRODUTO || item.DESCRICAO || modelo).trim();
    const lote = String(item.LOTE || item['LOTE_(COR_DO_TALÃO)'] || item.NUM_LOTE || '---').trim();

    // Prioriza o número real da OP (ORDEM / ORDEM_PRO) antes de ORDEM_P (F/QUADRO)
    const rawOrdemPc = String(item.ORDEM || item.ORDEM_PRO || item.ORDEM_PRODUCAO || item.NUM_ORDEM || item.OP || '').trim();
    const ordem = (rawOrdemPc && rawOrdemPc !== '---' && rawOrdemPc !== '#N/A' && rawOrdemPc.toUpperCase() !== 'F/QUADRO')
      ? rawOrdemPc
      : String(item.ORDEM_P || rawOrdemPc || `OP-${i + 1}`).trim();

    const qtdProgramada = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO'] || item.QTD_A_CORTAR);
    const saldoCort = getSaldoCorte(item);

    const abastecido = String(
      item['STATUS_DA_OPERAÇÃO_042'] ||
      item.STATUS_DA_OPERACAO_042 ||
      item.ABASTECIDO ||
      item.STATUS_SERIG_E_CORTE ||
      item.STATUS_CORTE ||
      item['STATUS_DA_OPERAÇÃO'] ||
      item.STATUS_DA_OPERACAO ||
      '---'
    ).trim().toUpperCase();

    // Ignora tudo que estiver como APOIO FINALIZADO
    if (abastecido === 'APOIO FINALIZADO' || abastecido.includes('APOIO FINALIZADO')) continue;

    // Colunas FOLLOW M2, FOLLOW PAR, FOLLOW UND, FOLLOW TECELAGEM
    const followM2 = getFlexibleField(item, ['FOLLOW_M2', 'FOLLOW M2', 'FOLLOWM2']);
    const followPar = getFlexibleField(item, ['FOLLOW_PAR', 'FOLLOW PAR', 'FOLLOWPAR']);
    const followUnd = getFlexibleField(item, ['FOLLOW_UND', 'FOLLOW UND', 'FOLLOWUND']);
    const followTecelagem = getFlexibleField(item, ['FOLLOW_TECELAGEM', 'FOLLOW TECELAGEM', 'FOLLOWTECELAGEM']);

    const dataOriginal = extractItemDate(item, 'planoCorte') || getStrictCleanDate(item.DATA_ORIGINAL) || '---';

    if (qtdProgramada <= 0 && saldoCort <= 0) continue;

    if (dataOriginal !== '---') {
      const dNum = parseDateToNumber(dataOriginal);
      if (dNum < pcStart || dNum > pcEnd) continue;
    }

    if (queryPlanoCorte) {
      const match = apoio.toLowerCase().includes(queryPlanoCorte) ||
        modelo.toLowerCase().includes(queryPlanoCorte) ||
        nomeProduto.toLowerCase().includes(queryPlanoCorte) ||
        lote.toLowerCase().includes(queryPlanoCorte) ||
        ordem.toLowerCase().includes(queryPlanoCorte) ||
        abastecido.toLowerCase().includes(queryPlanoCorte) ||
        familia.toLowerCase().includes(queryPlanoCorte) ||
        followM2.toLowerCase().includes(queryPlanoCorte) ||
        followPar.toLowerCase().includes(queryPlanoCorte) ||
        followUnd.toLowerCase().includes(queryPlanoCorte) ||
        followTecelagem.toLowerCase().includes(queryPlanoCorte);
      if (!match) continue;
    }

    listPlanoCorte.push({
      rawIndex: i,
      apoio,
      modelo,
      pessApoio,
      freq,
      supermercado,
      giroApoio,
      serigrafia,
      serigGiro,
      costura,
      kanbanCost,
      maqProg,
      montagem,
      sola,
      familia,
      semanaOriginal,
      dtEmbarque,
      semanaProducao,
      nomeProduto,
      lote,
      ordem,
      qtdProgramada,
      abastecido,
      followM2,
      followPar,
      followUnd,
      followTecelagem
    });
  }

  dataPlanoCorte = listPlanoCorte;

  // 6. ENTREGA DO MÊS (Agrupado por Mês de Embarque com Resumo por Status e Marca)
  const emStart = tabDateFilters.entregaMes.start ? parseDateToNumber(tabDateFilters.entregaMes.start) : 0;
  const emEnd = tabDateFilters.entregaMes.end ? parseDateToNumber(tabDateFilters.entregaMes.end) : 99999999;
  const listEntregaMes = [];

  const mesesNomes = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
  ];

  for (let i = 0; i < rawApiRecords.length; i++) {
    const item = rawApiRecords[i];

    const dtEmbarqueRaw = item.DT_EMBARQUE || item.DATA_EMBARQUE || item.EMBARQUE || '';
    const dtEmbarque = getStrictCleanDate(dtEmbarqueRaw);
    if (!dtEmbarque) continue;

    const dNum = parseDateToNumber(dtEmbarque);
    if (dNum < emStart || dNum > emEnd) continue;

    const abastecido = String(
      item['STATUS_DA_OPERAÇÃO_042'] ||
      item.STATUS_DA_OPERACAO_042 ||
      item.ABASTECIDO ||
      item.STATUS_SERIG_E_CORTE ||
      item.STATUS_CORTE ||
      item['STATUS_DA_OPERAÇÃO'] ||
      item.STATUS_DA_OPERACAO ||
      '---'
    ).trim().toUpperCase();

    if (abastecido === 'APOIO FINALIZADO' || abastecido.includes('APOIO FINALIZADO')) continue;

    const qtd = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO'] || item.QTD_A_CORTAR);
    if (qtd <= 0) continue;

    const parts = dtEmbarque.split('/');
    const mesIdx = parseInt(parts[1], 10) - 1;
    const anoStr = parts[2] && parts[2].length === 2 ? `20${parts[2]}` : (parts[2] || '2026');
    const monthSortKey = `${anoStr}-${String(mesIdx + 1).padStart(2, '0')}`;
    const monthTitle = mesIdx >= 0 && mesIdx < 12 ? `ENTREGA DE ${mesesNomes[mesIdx]}` : 'SEM MÊS';

    const semana = String(item.SEMANA || item.SEMANA_PRODUCAO || item.SEM || '---').trim();
    const lote = String(item.LOTE || item['LOTE_(COR_DO_TALÃO)'] || item.NUM_LOTE || '---').trim();

    // Prioriza o número real da OP (ORDEM / ORDEM_PRO) antes de ORDEM_P (F/QUADRO)
    const rawOrdem = String(item.ORDEM || item.ORDEM_PRO || item.ORDEM_PRODUCAO || item.NUM_ORDEM || item.OP || '').trim();
    const ordem = (rawOrdem && rawOrdem !== '---' && rawOrdem !== '#N/A' && rawOrdem.toUpperCase() !== 'F/QUADRO')
      ? rawOrdem
      : String(item.ORDEM_P || rawOrdem || `OP-${i + 1}`).trim();

    const nomeProduto = String(item.NOME_PRODUTO || item.DESCRICAO || item.MODELO || '---').trim();
    const modelo = String(item.MODELO || nomeProduto || '---').trim();

    // Lê diretamente a coluna MARCA da API (com fallback pelo produto/lote)
    const rawMarca = String(item.MARCA || '').trim().toUpperCase();
    let marca = (rawMarca && rawMarca !== '---' && rawMarca !== '#N/A') ? rawMarca : '';
    if (!marca) {
      const upperProd = nomeProduto.toUpperCase();
      const upperLote = lote.toUpperCase();
      if (upperProd.includes('FILA') || upperLote.startsWith('BRIT')) marca = 'FILA';
      else if (upperProd.includes('UMBRO') || upperLote.startsWith('BRI')) marca = 'UMBRO';
      else if (upperProd.includes('ASICS') || upperLote.startsWith('ASB')) marca = 'ASICS';
      else marca = 'OUTRAS';
    }

    // Consolida pendências de Follow (exceto MP OK) na coluna Retorno de Faturamento MP
    const fFields = [
      getFlexibleField(item, ['FOLLOW_M2', 'FOLLOW M2', 'FOLLOWM2']),
      getFlexibleField(item, ['FOLLOW_PAR', 'FOLLOW PAR', 'FOLLOWPAR']),
      getFlexibleField(item, ['FOLLOW_UND', 'FOLLOW UND', 'FOLLOWUND']),
      getFlexibleField(item, ['FOLLOW_TECELAGEM', 'FOLLOW TECELAGEM', 'FOLLOWTECELAGEM'])
    ]
      .map(v => String(v || '').trim())
      .filter(v => v && v !== '---' && v !== '-' && v.toUpperCase() !== 'MP OK' && v.toUpperCase() !== 'OK');

    const retornoMp = fFields.length > 0 ? fFields.join(' | ') : '---';

    if (queryEntregaMes) {
      const match = dtEmbarque.toLowerCase().includes(queryEntregaMes) ||
        monthTitle.toLowerCase().includes(queryEntregaMes) ||
        semana.toLowerCase().includes(queryEntregaMes) ||
        lote.toLowerCase().includes(queryEntregaMes) ||
        ordem.toLowerCase().includes(queryEntregaMes) ||
        nomeProduto.toLowerCase().includes(queryEntregaMes) ||
        modelo.toLowerCase().includes(queryEntregaMes) ||
        marca.toLowerCase().includes(queryEntregaMes) ||
        abastecido.toLowerCase().includes(queryEntregaMes) ||
        retornoMp.toLowerCase().includes(queryEntregaMes);
      if (!match) continue;
    }

    listEntregaMes.push({
      rawIndex: i,
      monthSortKey,
      monthTitle,
      dtEmbarque,
      dateNum: dNum,
      semana,
      lote,
      ordem,
      nomeProduto,
      modelo,
      marca,
      abastecido,
      retornoMp,
      qtd
    });
  }

  dataEntregaMes = listEntregaMes;

  sortCurrentDataset();
}

function sortCurrentDataset() {
  const sortByApoioSequence = (a, b) => {
    const keyA = (currentTab === 'serigrafia') ? a.serigrafia : a.apoio;
    const keyB = (currentTab === 'serigrafia') ? b.serigrafia : b.apoio;

    const cmp = compareApoioKeys(keyA, keyB);
    if (cmp !== 0) return cmp;
    return String(a.modelo || '').localeCompare(String(b.modelo || ''));
  };

  if (currentTab === 'apoio') dataApoio.sort(sortByApoioSequence);
  if (currentTab === 'corte') dataCorte.sort(sortByApoioSequence);
  if (currentTab === 'serigrafia') dataSerigrafia.sort(sortByApoioSequence);
  if (currentTab === 'retorno') dataRetorno.sort(sortByApoioSequence);
  if (currentTab === 'planoCorte') {
    dataPlanoCorte.sort((a, b) => {
      const cmp = compareApoioKeys(a.apoio, b.apoio);
      if (cmp !== 0) return cmp;
      return String(a.ordem || '').localeCompare(String(b.ordem || ''), undefined, { numeric: true });
    });
  }
}