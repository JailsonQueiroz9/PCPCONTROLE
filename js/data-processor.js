/**
 * Processamento, Indexação Rápida e Consolidação dos Dados da API
 */

let globalModelMetricsCache = null;
let globalDatesIndexed = false;

// Pré-calcula índices de busca, datas e métricas globais 1 única vez ao receber a API
function prepareApiIndex() {
  const giroByModelo = new Map();
  const giroOpsPorModelo = new Set();
  const kanbanProgByModelo = new Map();
  const kanbanCostByModelo = new Map();
  const supermercadoByModelo = new Map();
  const supOpsPorModelo = new Set();
  const giroApoioByModelo = new Map();
  const giroApoioOpsPorModelo = new Set();

  const dateSets = {
    apoio: new Set(),
    corte: new Set(),
    serigrafia: new Set(),
    retorno: new Set(),
    planoCorte: new Set(),
    entregaMes: new Set()
  };

  for (let i = 0, len = rawApiRecords.length; i < len; i++) {
    const item = rawApiRecords[i];

    const apoio = getLinhaApoioAlmox(item) || String(item.LINHA_APOIO_HEIJUNKA_ || 'SEM ALMOX').trim();
    const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();
    const nomeProduto = String(item.NOME_PRODUTO || item.DESCRICAO || modelo).trim();
    const serig = String(item.LINHA_SERIGRAFIA_ALMOX || '---').trim();
    const costura = String(item.LINHA_COSTURA_ || item.LINHA_COSTURA || '---').trim();
    const familia = String(item['FAMÍLIA_'] || item.FAMILIA || 'ENSACADO').trim();
    const lote = String(item.LOTE || item['LOTE_(COR_DO_TALÃO)'] || item.NUM_LOTE || '---').trim();
    const semana = String(item.SEMANA || item.SEMANA_PRODUCAO || item.SEM || '---').trim();

    const rawOrdem = String(item.ORDEM || item.ORDEM_PRO || item.ORDEM_PRODUCAO || item.NUM_ORDEM || item.OP || '').trim();
    const ordem = (rawOrdem && rawOrdem !== '---' && rawOrdem !== '#N/A' && rawOrdem.toUpperCase() !== 'F/QUADRO')
      ? rawOrdem
      : String(item.ORDEM_P || rawOrdem || `OP-${i + 1}`).trim();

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

    const fM2 = getFlexibleField(item, ['FOLLOW_M2', 'FOLLOW M2', 'FOLLOWM2']);
    const fPar = getFlexibleField(item, ['FOLLOW_PAR', 'FOLLOW PAR', 'FOLLOWPAR']);
    const fUnd = getFlexibleField(item, ['FOLLOW_UND', 'FOLLOW UND', 'FOLLOWUND']);
    const fTec = getFlexibleField(item, ['FOLLOW_TECELAGEM', 'FOLLOW TECELAGEM', 'FOLLOWTECELAGEM']);

    const dtEmbarque = getStrictCleanDate(item.DT_EMBARQUE || item.DATA_EMBARQUE || item.EMBARQUE || '');

    // Índice único em minúsculas para busca instantânea O(1) por registro
    item._idx = {
      apoio,
      modelo,
      nomeProduto,
      serig,
      costura,
      familia,
      lote,
      semana,
      ordem,
      marca,
      abastecido,
      dtEmbarque,
      fM2,
      fPar,
      fUnd,
      fTec,
      searchBlob: `${apoio}|${modelo}|${nomeProduto}|${serig}|${costura}|${familia}|${lote}|${semana}|${ordem}|${marca}|${abastecido}|${dtEmbarque}|${fM2}|${fPar}|${fUnd}|${fTec}`.toLowerCase()
    };

    // Coleta de datas únicas por aba
    const dApoio = extractItemDate(item, 'apoio');
    if (dApoio) dateSets.apoio.add(dApoio);

    if (isValidCorteRecord(item)) {
      const dCorte = extractItemDate(item, 'corte');
      if (dCorte) dateSets.corte.add(dCorte);
    }

    const serigUp = serig.toUpperCase();
    if (serigUp && serigUp !== 'N. SERIG' && serigUp !== 'N.SERIG' && serigUp !== 'SEM SERIGRAFIA' && serigUp !== 'SEM SERIG' && serigUp !== '---' && getSerigQty(item) > 0) {
      const dSerig = extractItemDate(item, 'serigrafia');
      if (dSerig) dateSets.serigrafia.add(dSerig);
    }

    const dRet = extractItemDate(item, 'retorno');
    if (dRet) dateSets.retorno.add(dRet);

    const dPc = extractItemDate(item, 'planoCorte');
    if (dPc) dateSets.planoCorte.add(dPc);

    if (dtEmbarque) dateSets.entregaMes.add(dtEmbarque);

    // Métricas consolidadas por modelo
    const modKey = modelo.toUpperCase();
    if (!modKey || modKey === '---') continue;

    const giroVal = getSerigGiro(item);
    if (giroVal > 0) {
      const uniqueKey = ordem ? `${modKey}|||${ordem}|||${giroVal}` : `${modKey}|||ROW_${i}`;
      if (!giroOpsPorModelo.has(uniqueKey)) {
        giroOpsPorModelo.add(uniqueKey);
        giroByModelo.set(modKey, (giroByModelo.get(modKey) || 0) + giroVal);
      }
    }

    const kProg = getKanbanCostProg(item);
    if (kProg > 0) kanbanProgByModelo.set(modKey, (kanbanProgByModelo.get(modKey) || 0) + kProg);

    const kCost = getKanbanCostAbast(item);
    if (kCost > 0) kanbanCostByModelo.set(modKey, (kanbanCostByModelo.get(modKey) || 0) + kCost);

    const supVal = getSupermercado(item);
    if (supVal > 0) {
      const uniqueSupKey = ordem ? `${modKey}|||${ordem}|||${supVal}` : `${modKey}|||SUP_${i}`;
      if (!supOpsPorModelo.has(uniqueSupKey)) {
        supOpsPorModelo.add(uniqueSupKey);
        supermercadoByModelo.set(modKey, (supermercadoByModelo.get(modKey) || 0) + supVal);
      }
    }

    const giroAVal = getValorApoioComFallback(item);
    if (giroAVal > 0) {
      const uniqueGiroAKey = ordem ? `${modKey}|||${ordem}|||${giroAVal}` : `${modKey}|||GA_${i}`;
      if (!giroApoioOpsPorModelo.has(uniqueGiroAKey)) {
        giroApoioOpsPorModelo.add(uniqueGiroAKey);
        giroApoioByModelo.set(modKey, (giroApoioByModelo.get(modKey) || 0) + giroAVal);
      }
    }
  }

  Object.keys(dateSets).forEach(tab => {
    const sorted = Array.from(dateSets[tab]).sort((a, b) => parseDateToNumber(a) - parseDateToNumber(b));
    tabDateFilters[tab].allDates = sorted;
  });

  globalModelMetricsCache = {
    giroByModelo,
    kanbanProgByModelo,
    kanbanCostByModelo,
    supermercadoByModelo,
    giroApoioByModelo
  };
  globalDatesIndexed = true;
}

function syncTabSortedDates(tab) {
  const sorted = tabDateFilters[tab].allDates || [];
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
}

function rebuildAllData() {
  if (!globalDatesIndexed && rawApiRecords.length > 0) prepareApiIndex();
  rebuildTabData(currentTab);
}

// Processa SOMENTE a aba solicitada (evita trabalho inútil nas outras 5 abas)
function rebuildTabData(targetTab = currentTab) {
  if (!globalDatesIndexed && rawApiRecords.length > 0) {
    prepareApiIndex();
  }
  if (!globalModelMetricsCache) return;

  syncTabSortedDates(targetTab);
  updateTopBarPeriodDisplay();

  const {
    giroByModelo,
    kanbanProgByModelo,
    kanbanCostByModelo,
    supermercadoByModelo,
    giroApoioByModelo
  } = globalModelMetricsCache;

  const query = String(tabSearchQueries[targetTab] || '').trim().toLowerCase();
  const nStart = tabDateFilters[targetTab].start ? parseDateToNumber(tabDateFilters[targetTab].start) : 0;
  const nEnd = tabDateFilters[targetTab].end ? parseDateToNumber(tabDateFilters[targetTab].end) : 99999999;

  // 1. APOIO ALMOX
  if (targetTab === 'apoio') {
    const mapApoio = new Map();
    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      if (query && !item._idx.searchBlob.includes(query)) continue;

      const dateKey = extractItemDate(item, 'apoio');
      const qty = getItemQty(item);
      if (!dateKey || qty <= 0) continue;

      const dNum = parseDateToNumber(dateKey);
      if (dNum < nStart || dNum > nEnd) continue;

      const apoio = item._idx.apoio || 'SEM ALMOX';
      const modelo = item._idx.modelo;
      const rowKey = `${apoio}|||${modelo}`;
      let entry = mapApoio.get(rowKey);

      if (!entry) {
        const modUpper = modelo.toUpperCase();
        entry = {
          apoio,
          modelo,
          pessApoio: getPessApoio(item),
          freq: item.FREQ !== undefined && item.FREQ !== null ? String(item.FREQ) : '0',
          serigrafia: item._idx.serig,
          pintores: item.PINTORES_FINAL || item.PINTORES || '0',
          costura: item._idx.costura,
          pessCos: item['PESS_COS.'] !== undefined && item['PESS_COS.'] !== null ? String(item['PESS_COS.']) : '0',
          maqProg: getMaqProg(item),
          montagem: String(item.LINHA_MONTAGEM || '---').trim(),
          pessMont: item['PESS_MONT.'] !== undefined && item['PESS_MONT.'] !== null ? String(item['PESS_MONT.']) : '0',
          sola: String(item.SOLA || '').trim(),
          familia: item._idx.familia,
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
    sortCurrentDataset();
    return;
  }

  // 2. CORTE
  if (targetTab === 'corte') {
    const mapCorte = new Map();
    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      if (!isValidCorteRecord(item)) continue;
      if (query && !item._idx.searchBlob.includes(query)) continue;

      const dateKey = extractItemDate(item, 'corte');
      if (!dateKey) continue;

      const dNum = parseDateToNumber(dateKey);
      if (dNum < nStart || dNum > nEnd) continue;

      const rawApoio = getLinhaApoioAlmox(item);
      if (!rawApoio || rawApoio === '---' || rawApoio.toUpperCase() === 'N/A') continue;

      const cAuto = parseNumericValue(item.CORTE_AUTO);
      const cManual = parseNumericValue(item.CORTE_MANUAL);
      const saldoCorte = getSaldoCorte(item);
      const totalCorte = saldoCorte > 0 ? saldoCorte : (cAuto + cManual);

      const serig = String(item.LINHA_SERIGRAFIA_ALMOX || 'SEM SERIG').trim();
      const modelo = item._idx.modelo;
      const status = String(item.STATUS_CORTE || item.STATUS_DA_OPERAÇÃO || 'EM GIRO').trim();

      const rowKey = `${rawApoio}|||${serig}|||${modelo}`;
      let entry = mapCorte.get(rowKey);
      if (!entry) {
        entry = {
          apoio: rawApoio,
          serig,
          modelo,
          status,
          totalAuto: 0,
          totalManual: 0,
          totalVolume: 0,
          totalSaldoCorte: 0,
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
    sortCurrentDataset();
    return;
  }

  // 3. SERIGRAFIA
  if (targetTab === 'serigrafia') {
    const mapSerig = new Map();
    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      if (query && !item._idx.searchBlob.includes(query)) continue;

      const dateKey = extractItemDate(item, 'serigrafia');
      const qty = getSerigQty(item);
      if (!dateKey || qty <= 0) continue;

      const dNum = parseDateToNumber(dateKey);
      if (dNum < nStart || dNum > nEnd) continue;

      const serigrafia = item._idx.serig;
      const serigNorm = serigrafia.toUpperCase();
      if (!serigrafia || serigNorm === 'N. SERIG' || serigNorm === 'N.SERIG' || serigNorm === 'SEM SERIGRAFIA' || serigNorm === 'SEM SERIG' || serigNorm === '---') {
        continue;
      }

      const apoio = item._idx.apoio || 'SEM ALMOX';
      const modelo = item._idx.modelo;
      const rowKey = `${serigrafia}|||${apoio}|||${modelo}`;
      let entry = mapSerig.get(rowKey);

      if (!entry) {
        const modUpper = modelo.toUpperCase();
        entry = {
          serigrafia,
          apoio,
          modelo,
          pessApoio: getPessApoio(item),
          pintores: item.PINTORES_FINAL || item.PINTORES || '0',
          cor: item.COR || item.DESC_COR || 'Cor padrão',
          costura: item._idx.costura,
          pessCos: item['PESS_COS.'] !== undefined && item['PESS_COS.'] !== null ? String(item['PESS_COS.']) : '0',
          maqProg: getMaqProg(item),
          freq: item.FREQ !== undefined && item.FREQ !== null ? String(item.FREQ) : '0',
          montagem: String(item.LINHA_MONTAGEM || '---').trim(),
          pessMont: item['PESS_MONT.'] !== undefined && item['PESS_MONT.'] !== null ? String(item['PESS_MONT.']) : '0',
          sola: String(item.SOLA || '').trim(),
          familia: item._idx.familia,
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
    sortCurrentDataset();
    return;
  }

  // 4. RETORNO
  if (targetTab === 'retorno') {
    const mapRetorno = new Map();
    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      if (query && !item._idx.searchBlob.includes(query)) continue;

      const dateKey = extractItemDate(item, 'retorno');
      const qty = getItemQty(item);
      if (!dateKey || qty <= 0) continue;

      const dNum = parseDateToNumber(dateKey);
      if (dNum < nStart || dNum > nEnd) continue;

      const apoio = item._idx.apoio || 'SEM ALMOX';
      const modelo = item._idx.modelo;
      const tipoOrigem = getTipoRetorno(item);
      const rowKey = `${apoio}|||${modelo}|||${tipoOrigem}`;
      let entry = mapRetorno.get(rowKey);

      if (!entry) {
        const modUpper = modelo.toUpperCase();
        entry = {
          apoio,
          modelo,
          pessApoio: getPessApoio(item),
          freq: item.FREQ !== undefined && item.FREQ !== null ? String(item.FREQ) : '0',
          serigrafia: item._idx.serig,
          pintores: item.PINTORES_FINAL || item.PINTORES || '0',
          costura: item._idx.costura,
          pessCos: item['PESS_COS.'] !== undefined && item['PESS_COS.'] !== null ? String(item['PESS_COS.']) : '0',
          maqProg: getMaqProg(item),
          montagem: String(item.LINHA_MONTAGEM || '---').trim(),
          pessMont: item['PESS_MONT.'] !== undefined && item['PESS_MONT.'] !== null ? String(item['PESS_MONT.']) : '0',
          sola: String(item.SOLA || '').trim(),
          familia: item._idx.familia,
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
    sortCurrentDataset();
    return;
  }

  // 5. PLANO DE CORTE
  if (targetTab === 'planoCorte') {
    const hasSelector = selectedApoioModeloFilter && selectedApoioModeloFilter.size > 0;
    const listPlanoCorte = [];

    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      const idx = item._idx;

      if (idx.abastecido === 'APOIO FINALIZADO' || idx.abastecido.includes('APOIO FINALIZADO')) continue;
      if (query && !idx.searchBlob.includes(query)) continue;

      if (hasSelector) {
        const aKey = `APOIO::${idx.apoio.toUpperCase()}`;
        const mKey = `MODELO::${idx.modelo.toUpperCase()}`;
        if (!selectedApoioModeloFilter.has(aKey) && !selectedApoioModeloFilter.has(mKey)) continue;
      }

      const qtdProgramada = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO'] || item.QTD_A_CORTAR);
      const saldoCort = getSaldoCorte(item);
      if (qtdProgramada <= 0 && saldoCort <= 0) continue;

      const dataOriginal = extractItemDate(item, 'planoCorte') || getStrictCleanDate(item.DATA_ORIGINAL) || '---';
      if (dataOriginal !== '---') {
        const dNum = parseDateToNumber(dataOriginal);
        if (dNum < nStart || dNum > nEnd) continue;
      }

      const modUpper = idx.modelo.toUpperCase();
      listPlanoCorte.push({
        rawIndex: i,
        apoio: idx.apoio,
        modelo: idx.modelo,
        pessApoio: getPessApoio(item),
        freq: item.FREQ !== undefined && item.FREQ !== null && String(item.FREQ).trim() !== '' ? String(item.FREQ).trim() : '0',
        supermercado: supermercadoByModelo.get(modUpper) || getSupermercado(item),
        giroApoio: giroApoioByModelo.get(modUpper) || getValorApoioComFallback(item),
        serigrafia: idx.serig,
        serigGiro: giroByModelo.get(modUpper) || getSerigGiro(item),
        costura: idx.costura,
        kanbanCost: kanbanCostByModelo.get(modUpper) || getKanbanCostAbast(item),
        maqProg: getMaqProg(item),
        montagem: String(item.LINHA_MONTAGEM || '---').trim(),
        sola: String(item.SOLA || item.SOLADO || '').trim(),
        familia: idx.familia,
        semanaOriginal: String(item.SEMANA_ORIGINAL || item.SEM_ORIGINAL || '---').trim(),
        dtEmbarque: idx.dtEmbarque || String(item.DT_EMBARQUE || item.DATA_EMBARQUE || '---').trim(),
        semanaProducao: idx.semana,
        nomeProduto: idx.nomeProduto,
        lote: idx.lote,
        ordem: idx.ordem,
        qtdProgramada,
        abastecido: idx.abastecido,
        followM2: idx.fM2,
        followPar: idx.fPar,
        followUnd: idx.fUnd,
        followTecelagem: idx.fTec
      });
    }

    dataPlanoCorte = listPlanoCorte;
    sortCurrentDataset();
    return;
  }

  // 6. ENTREGA DO MÊS
  if (targetTab === 'entregaMes') {
    const listEntregaMes = [];
    const mesesNomes = [
      'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
      'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
    ];

    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      const idx = item._idx;

      if (!idx.dtEmbarque) continue;
      if (idx.abastecido === 'APOIO FINALIZADO' || idx.abastecido.includes('APOIO FINALIZADO')) continue;
      if (query && !idx.searchBlob.includes(query)) continue;

      const dNum = parseDateToNumber(idx.dtEmbarque);
      if (dNum < nStart || dNum > nEnd) continue;

      const qtd = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO'] || item.QTD_A_CORTAR);
      if (qtd <= 0) continue;

      const parts = idx.dtEmbarque.split('/');
      const mesIdx = parseInt(parts[1], 10) - 1;
      const anoStr = parts[2] && parts[2].length === 2 ? `20${parts[2]}` : (parts[2] || '2026');
      const monthSortKey = `${anoStr}-${String(mesIdx + 1).padStart(2, '0')}`;
      const monthTitle = mesIdx >= 0 && mesIdx < 12 ? `ENTREGA DE ${mesesNomes[mesIdx]}` : 'SEM MÊS';

      // Aplica filtro da caixa seletora de meses na aba Entrega do Mês
      if (selectedEntregaMesMonths && selectedEntregaMesMonths.size > 0 && !selectedEntregaMesMonths.has(monthSortKey)) {
        continue;
      }

      const fFields = [idx.fM2, idx.fPar, idx.fUnd, idx.fTec]
        .map(v => String(v || '').trim())
        .filter(v => v && v !== '---' && v !== '-' && v.toUpperCase() !== 'MP OK' && v.toUpperCase() !== 'OK');

      listEntregaMes.push({
        rawIndex: i,
        monthSortKey,
        monthTitle,
        dtEmbarque: idx.dtEmbarque,
        dateNum: dNum,
        semana: idx.semana,
        lote: idx.lote,
        ordem: idx.ordem,
        nomeProduto: idx.nomeProduto,
        modelo: idx.modelo,
        marca: idx.marca,
        abastecido: idx.abastecido,
        retornoMp: fFields.length > 0 ? fFields.join(' | ') : '---',
        qtd
      });
    }

    dataEntregaMes = listEntregaMes;
    sortCurrentDataset();
  }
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
  else if (currentTab === 'corte') dataCorte.sort(sortByApoioSequence);
  else if (currentTab === 'serigrafia') dataSerigrafia.sort(sortByApoioSequence);
  else if (currentTab === 'retorno') dataRetorno.sort(sortByApoioSequence);
  else if (currentTab === 'planoCorte') {
    dataPlanoCorte.sort((a, b) => {
      const cmp = compareApoioKeys(a.apoio, b.apoio);
      if (cmp !== 0) return cmp;
      return String(a.ordem || '').localeCompare(String(b.ordem || ''), undefined, { numeric: true });
    });
  } else if (currentTab === 'entregaMes') {
    dataEntregaMes.sort((a, b) => {
      const cmp = sortDescending ? (a.dateNum - b.dateNum) : (b.dateNum - a.dateNum);
      if (cmp !== 0) return cmp;
      return String(a.ordem || '').localeCompare(String(b.ordem || ''), undefined, { numeric: true });
    });
  }
}
