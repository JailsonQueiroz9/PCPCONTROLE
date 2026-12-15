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
    entregaMes: new Set(),
    programacao: new Set()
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
    if (dApoio) dateSets.programacao.add(dApoio);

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
    const hasAbastSelector = selectedPlanoCorteAbastecidoFilter && selectedPlanoCorteAbastecidoFilter.size > 0;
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

      if (hasAbastSelector) {
        const abNorm = String(idx.abastecido || '---').trim().toUpperCase();
        if (!selectedPlanoCorteAbastecidoFilter.has(abNorm)) continue;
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
        dataOriginal,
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
    return;
  }

  // 7. PROGRAMAÇÃO (Compila todas as semanas atrasadas em 1 única coluna antes da Semana Atual)
  if (targetTab === 'programacao') {
    // Calcula o número da semana ISO atual automaticamente pela data do sistema (hoje)
    const getCurrentIndustrialWeek = () => {
      const now = new Date();
      const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
      const dayNum = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    };

    const currentWeekNum = getCurrentIndustrialWeek(); // Ex: 50
    // A coluna compilada de atraso representa exatamente 1 semana antes da atual (ex: 49 quando atual = 50)
    const atrasoWeekNum = currentWeekNum > 1 ? (currentWeekNum - 1) : 52;
    const atrasoWeekLabel = String(atrasoWeekNum);
    const atrasoWeekKey = 'W_ATRASO';

    const getCanonicalMonthForWeek = (weekNum) => {
      if (weekNum >= 48 && weekNum <= 53) return { monthIdx: 11, monthName: 'Dezembro', seqOrder: weekNum };
      if (weekNum >= 44 && weekNum <= 47) return { monthIdx: 10, monthName: 'Novembro', seqOrder: weekNum };
      if (weekNum >= 1 && weekNum <= 4)   return { monthIdx: 0,  monthName: 'Janeiro',  seqOrder: 100 + weekNum };
      if (weekNum >= 5 && weekNum <= 8)   return { monthIdx: 1,  monthName: 'Fevereiro',seqOrder: 100 + weekNum };
      if (weekNum >= 9 && weekNum <= 13)  return { monthIdx: 2,  monthName: 'Março',    seqOrder: 100 + weekNum };
      if (weekNum >= 14 && weekNum <= 17) return { monthIdx: 3,  monthName: 'Abril',    seqOrder: 100 + weekNum };
      if (weekNum >= 18 && weekNum <= 22) return { monthIdx: 4,  monthName: 'Maio',     seqOrder: 100 + weekNum };
      if (weekNum >= 23 && weekNum <= 26) return { monthIdx: 5,  monthName: 'Junho',    seqOrder: 100 + weekNum };
      if (weekNum >= 27 && weekNum <= 30) return { monthIdx: 6,  monthName: 'Julho',    seqOrder: 100 + weekNum };
      if (weekNum >= 31 && weekNum <= 35) return { monthIdx: 7,  monthName: 'Agosto',   seqOrder: 100 + weekNum };
      if (weekNum >= 36 && weekNum <= 39) return { monthIdx: 8,  monthName: 'Setembro', seqOrder: 100 + weekNum };
      if (weekNum >= 40 && weekNum <= 43) return { monthIdx: 9,  monthName: 'Outubro',  seqOrder: 100 + weekNum };
      return { monthIdx: 0, monthName: 'Geral', seqOrder: 999 };
    };

    const currentCanon = getCanonicalMonthForWeek(currentWeekNum);
    const atrasoCanon = getCanonicalMonthForWeek(atrasoWeekNum);

    // Determina se uma semana é anterior à semana atual considerando virada de ano (ex: atual = 50 -> 1..49 são atrasadas; atual = 2 -> 40..53 e 1 são atrasadas)
    const isWeekBeforeCurrent = (wNum) => {
      if (currentWeekNum >= 40) {
        // Estamos no fim do ano (ex: sem 50): semanas 1..39 são do próximo ano (futuras), semanas 40..(currentWeekNum-1) são atrasadas
        return wNum >= 40 && wNum < currentWeekNum;
      } else {
        // Estamos no início/meio do ano (ex: sem 2..39): semanas >= 40 (ano anterior) ou < currentWeekNum são atrasadas
        return wNum >= 40 || wNum < currentWeekNum;
      }
    };

    const mapProg = new Map();
    const weeksCatalog = new Map();

    // Garante que a coluna compilada (1 semana antes da atual) sempre exista à esquerda da semana atual
    weeksCatalog.set(atrasoWeekKey, {
      weekKey: atrasoWeekKey,
      weekNum: atrasoWeekNum,
      weekLabel: atrasoWeekLabel,
      monthIdx: atrasoCanon.monthIdx,
      monthName: atrasoCanon.monthName,
      monthSortKey: String(atrasoCanon.seqOrder >= 100 ? `2026-${String(atrasoCanon.monthIdx + 1).padStart(2, '0')}` : `2025-${String(atrasoCanon.monthIdx + 1).padStart(2, '0')}`),
      seqOrder: currentCanon.seqOrder - 1,
      isCompiledAtraso: true
    });

    const getNumField = (it, keys) => {
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        if (it[key] !== undefined && it[key] !== null && String(it[key]).trim() !== '') {
          const val = parseNumericValue(it[key]);
          if (val > 0) return val;
        }
      }
      for (const prop in it) {
        const norm = prop.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
        for (let k = 0; k < keys.length; k++) {
          const targetNorm = keys[k].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
          if (norm === targetNorm && it[prop] !== undefined && it[prop] !== null && String(it[prop]).trim() !== '') {
            return parseNumericValue(it[prop]);
          }
        }
      }
      return 0;
    };

    const getStrField = (it, keys, fallback = '') => {
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        if (it[key] !== undefined && it[key] !== null && String(it[key]).trim() !== '') {
          return String(it[key]).trim();
        }
      }
      for (const prop in it) {
        const norm = prop.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
        for (let k = 0; k < keys.length; k++) {
          const targetNorm = keys[k].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
          if (norm === targetNorm && it[prop] !== undefined && it[prop] !== null && String(it[prop]).trim() !== '') {
            return String(it[prop]).trim();
          }
        }
      }
      return fallback;
    };

    const normalizeCabedalBase = (rawMod) => {
      let s = String(rawMod || '').trim().toUpperCase().replace(/\s+/g, ' ');
      s = s.replace(/\s+(W|M)$/i, '');
      return s;
    };

    const getIsoWeekFromDateStr = (dStr) => {
      if (!dStr) return 0;
      const p = String(dStr).split('/').map(Number);
      if (p.length < 2 || !p[0] || !p[1]) return 0;
      let yr = p[2] !== undefined ? p[2] : new Date().getFullYear();
      if (yr < 100) yr += 2000;
      const d = new Date(Date.UTC(yr, p[1] - 1, p[0]));
      if (isNaN(d.getTime())) return 0;
      const dayNum = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    };

    const isMontOrCost = (programacaoSubTab === 'montagem' || programacaoSubTab === 'costura');

    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      const idx = item._idx;

      // Na Montagem e Costura, não descarta registros com APOIO FINALIZADO
      if (!isMontOrCost && (idx.abastecido === 'APOIO FINALIZADO' || idx.abastecido.includes('APOIO FINALIZADO'))) {
        continue;
      }

      const itemBrandNorm = String(idx.marca || 'OUTRAS').trim().toUpperCase();
      if (programacaoBrandFilter && programacaoBrandFilter !== 'TODAS' && itemBrandNorm !== programacaoBrandFilter) {
        continue;
      }

      let qty = 0;
      if (programacaoSubTab === 'serigrafia') qty = getSerigQty(item);
      else if (programacaoSubTab === 'costura') qty = getProdCosturaQty(item);
      else if (programacaoSubTab === 'montagem') qty = getProdMontagemQty(item);
      else qty = getQtdApoioOnly(item);
      if (qty <= 0) continue;

      const dateKey = isMontOrCost
        ? (idx.dtEmbarque || extractItemDate(item, 'apoio'))
        : (((programacaoSubTab === 'serigrafia') ? extractItemDate(item, 'serigrafia') : extractItemDate(item, 'apoio')) || idx.dtEmbarque);

      // Aplica filtro de data somente se o usuário selecionou um intervalo personalizado (start ou end)
      const hasCustomDateFilter = Boolean(tabDateFilters[targetTab].start || tabDateFilters[targetTab].end);
      if (hasCustomDateFilter && dateKey) {
        const dNum = parseDateToNumber(dateKey);
        if (dNum < nStart || dNum > nEnd) continue;
      }

      const rawSem = String(idx.semana || '').replace(/[^0-9]/g, '');
      let weekNum = rawSem ? parseInt(rawSem, 10) : 0;
      if (weekNum <= 0 && dateKey) {
        weekNum = getIsoWeekFromDateStr(dateKey);
      }
      if (weekNum <= 0 && !isMontOrCost) continue;

      const isAtrasada = (weekNum <= 0) || isWeekBeforeCurrent(weekNum);
      const targetWeekKey = isAtrasada ? atrasoWeekKey : `W_${String(weekNum).padStart(2, '0')}`;

      if (!isAtrasada && !weeksCatalog.has(targetWeekKey)) {
        const canon = getCanonicalMonthForWeek(weekNum);
        const monthSortKey = String(canon.seqOrder >= 100 ? `2026-${String(canon.monthIdx + 1).padStart(2, '0')}` : `2025-${String(canon.monthIdx + 1).padStart(2, '0')}`);
        weeksCatalog.set(targetWeekKey, {
          weekKey: targetWeekKey,
          weekNum,
          weekLabel: String(weekNum),
          monthIdx: canon.monthIdx,
          monthName: canon.monthName,
          monthSortKey,
          seqOrder: canon.seqOrder,
          isCompiledAtraso: false
        });
      }

      const marca = idx.marca || 'OUTRAS';
      const cabedal = normalizeCabedalBase(idx.modelo);
      const linhaNova = getStrField(item, ['LINHA_NOVA', 'LINHA NOVA', 'LINHANOVA'], idx.apoio || '---');
      const rowKey = `${marca}|||${cabedal}`;

      let entry = mapProg.get(rowKey);
      if (!entry) {
        const fFreq = getStrField(item, ['FREQ_SIM', 'TEM_FREQ', 'FREQ_STATUS'], (parseNumericValue(item.FREQ) > 0 ? 'SIM' : ''));
        const fFuse = getStrField(item, ['FUSE', 'TEM_FUSE'], (getNumField(item, ['PESS_FUSE', 'PESS._FUSE', 'PESSFUSE']) > 0 ? 'SIM' : ''));
        const ov = (programacaoUserOverrides && programacaoUserOverrides[rowKey]) || {};
        entry = {
          rowKey,
          marca,
          cabedal,
          metaApoio: ov.metaApoio !== undefined ? ov.metaApoio : (getNumField(item, ['META_APOIO', 'META APOIO', 'METAApoio']) || 900),
          metaSer: ov.metaSer !== undefined ? ov.metaSer : (getNumField(item, ['META_SER', 'META_SERIG', 'META SER', 'META SERIG']) || 960),
          metaFreq: ov.metaFreq !== undefined ? ov.metaFreq : (getNumField(item, ['META_FREQ', 'META FREQ']) || 900),
          pessoas: parseNumericValue(getPessApoio(item)),
          freq: parseNumericValue(item.FREQ),
          point: getNumField(item, ['POINT', 'PONTOS', 'PONTO']),
          tempoCorte: getNumField(item, ['TEMPO_CORTE', 'TEMPO CORTE', 'TEMPOCORTE']),
          tempoCortAutom: getNumField(item, ['TEMPO_CORT_AUTOM', 'TEMPO_CORTE_AUTO', 'TEMPO CORT AUTOM']),
          tempoApoio: getNumField(item, ['TEMPO_APOIO', 'TEMPO APOIO', 'TEMPOAPOIO']),
          tempoSerigrafia: getNumField(item, ['TEMPO_SERIGRAFIA', 'TEMPO_SERIG', 'TEMPO SERIGRAFIA']),
          pessSer: parseNumericValue(item.PINTORES_FINAL || item.PINTORES || getNumField(item, ['PESS_SER', 'PESS._SER'])),
          pessFreq: getNumField(item, ['PESS_FREQ', 'PESS._FREQ', 'PESSFREQ']),
          pessFuse: getNumField(item, ['PESS_FUSE', 'PESS._FUSE', 'PESSFUSE']),
          familia: idx.familia || 'ENSACADO',
          fuse: ov.fuse !== undefined ? ov.fuse : fFuse,
          freqFlag: ov.freqFlag !== undefined ? ov.freqFlag : fFreq,
          linhaNova: ov.linhaNova !== undefined ? ov.linhaNova : linhaNova,
          linhasSet: new Set([linhaNova]),
          weeks: Object.create(null),
          recordsByWeek: Object.create(null),
          totalGeral: 0
        };
        mapProg.set(rowKey, entry);
      } else {
        const ovUpd = (programacaoUserOverrides && programacaoUserOverrides[rowKey]) || {};
        if (ovUpd.linhaNova === undefined && linhaNova && linhaNova !== '---') {
          entry.linhasSet.add(linhaNova);
          entry.linhaNova = Array.from(entry.linhasSet).sort(compareApoioKeys)[0];
        }
        if (entry.pessoas === 0) entry.pessoas = parseNumericValue(getPessApoio(item));
        if (entry.freq === 0) entry.freq = parseNumericValue(item.FREQ);
        if (entry.pessSer === 0) entry.pessSer = parseNumericValue(item.PINTORES_FINAL || item.PINTORES || 0);
      }

      entry.weeks[targetWeekKey] = (entry.weeks[targetWeekKey] || 0) + qty;
      entry.totalGeral += qty;
      if (!entry.recordsByWeek[targetWeekKey]) entry.recordsByWeek[targetWeekKey] = [];
      entry.recordsByWeek[targetWeekKey].push(item);
    }

    programacaoWeeksList = Array.from(weeksCatalog.values()).sort((a, b) => a.seqOrder - b.seqOrder);

    let allProgRows = Array.from(mapProg.values());

    // Atualiza seletor de Linha Nova com as linhas disponíveis para a marca filtrada
    const linhaSelEl = document.getElementById('programacaoLinhaFilterSelect');
    if (linhaSelEl) {
      const linhasSet = new Set();
      allProgRows.forEach(r => {
        if (r.linhaNova && r.linhaNova !== '---') linhasSet.add(String(r.linhaNova).toUpperCase());
      });
      const sortedLinhas = Array.from(linhasSet).sort(compareApoioKeys);
      const currentVal = programacaoLinhaFilter || 'TODAS';
      linhaSelEl.innerHTML = `<option value="TODAS">Linha Nova: Todas</option>` +
        sortedLinhas.map(ln => `<option value="${ln}" ${ln === currentVal ? 'selected' : ''}>Linha: ${ln}</option>`).join('');
    }

    // Filtra por Linha Nova e busca textual considerando valores editados pelo usuário
    if (programacaoLinhaFilter && programacaoLinhaFilter !== 'TODAS') {
      allProgRows = allProgRows.filter(r => String(r.linhaNova || '').trim().toUpperCase() === programacaoLinhaFilter);
    }
    if (query) {
      allProgRows = allProgRows.filter(r => {
        const blob = `${r.marca}|${r.cabedal}|${r.familia}|${r.linhaNova}|${r.fuse}|${r.freqFlag}`.toLowerCase();
        return blob.includes(query);
      });
    }

    dataProgramacao = allProgRows;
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

      const hasDateA = a.dataOriginal && a.dataOriginal !== '---';
      const hasDateB = b.dataOriginal && b.dataOriginal !== '---';
      if (hasDateA !== hasDateB) return hasDateA ? -1 : 1;

      if (hasDateA && hasDateB) {
        const dA = parseDateToNumber(a.dataOriginal);
        const dB = parseDateToNumber(b.dataOriginal);
        if (dA !== dB) return sortDescending ? (dA - dB) : (dB - dA);
      }

      return String(a.ordem || '').localeCompare(String(b.ordem || ''), undefined, { numeric: true });
    });
  } else if (currentTab === 'programacao') {
    const brandOrder = { 'UMBRO': 1, 'FILA': 2, 'ASICS': 3 };
    const customOrderMap = new Map();
    if (Array.isArray(programacaoCustomRowOrder)) {
      programacaoCustomRowOrder.forEach((k, i) => customOrderMap.set(k, i));
    }
    dataProgramacao.sort((a, b) => {
      const idxA = customOrderMap.has(a.rowKey) ? customOrderMap.get(a.rowKey) : -1;
      const idxB = customOrderMap.has(b.rowKey) ? customOrderMap.get(b.rowKey) : -1;
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      const ba = brandOrder[a.marca] || 9;
      const bb = brandOrder[b.marca] || 9;
      if (ba !== bb) return ba - bb;
      const aNA = (!a.linhaNova || a.linhaNova === '#N/A' || a.linhaNova === '---') ? 1 : 0;
      const bNA = (!b.linhaNova || b.linhaNova === '#N/A' || b.linhaNova === '---') ? 1 : 0;
      if (aNA !== bNA) return aNA - bNA;
      const cmpLinha = compareApoioKeys(a.linhaNova, b.linhaNova);
      if (cmpLinha !== 0) return cmpLinha;
      return String(a.cabedal || '').localeCompare(String(b.cabedal || ''), 'pt-BR', { numeric: true });
    });
  } else if (currentTab === 'entregaMes') {
    dataEntregaMes.sort((a, b) => {
      const cmp = sortDescending ? (a.dateNum - b.dateNum) : (b.dateNum - a.dateNum);
      if (cmp !== 0) return cmp;
      return String(a.ordem || '').localeCompare(String(b.ordem || ''), undefined, { numeric: true });
    });
  }
}
