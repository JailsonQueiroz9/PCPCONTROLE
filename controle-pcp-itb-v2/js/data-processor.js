/**
 * Processamento, Consolidação e Ordenação dos Dados da API
 */

function rebuildAllData() {
  const query = activeSearchQuery.toLowerCase();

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

    const opId = String(item.ORDEM || item.ORDEM_PRODUCAO || item.NUM_ORDEM || item.OP || '').trim();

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

  ['apoio', 'corte', 'serigrafia', 'retorno'].forEach(tab => {
    const dSet = new Set();
    for (let i = 0, len = rawApiRecords.length; i < len; i++) {
      const item = rawApiRecords[i];
      if (tab === 'corte' && !isValidCorteRecord(item)) continue;
      if (tab === 'serigrafia') {
        const serig = String(item.LINHA_SERIGRAFIA_ALMOX || '').trim().toUpperCase();
        if (!serig || serig === 'N. SERIG' || serig === 'N.SERIG' || serig === 'SEM SERIGRAFIA' || serig === 'SEM SERIG' || serig === '---') continue;
        if (getSerigQty(item) <= 0) continue;
      }
      const dk = extractItemDate(item, tab);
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

    if (query) {
      const match = apoio.toLowerCase().includes(query) || modelo.toLowerCase().includes(query) ||
        serigrafia.toLowerCase().includes(query) || costura.toLowerCase().includes(query) ||
        familia.toLowerCase().includes(query);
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

    if (query) {
      const match = apoio.toLowerCase().includes(query) || modelo.toLowerCase().includes(query) ||
        serig.toLowerCase().includes(query) || status.toLowerCase().includes(query);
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

    if (query) {
      const match = serigrafia.toLowerCase().includes(query) || modelo.toLowerCase().includes(query) ||
        apoio.toLowerCase().includes(query) || cor.toLowerCase().includes(query);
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

    if (query) {
      const match = apoio.toLowerCase().includes(query) || modelo.toLowerCase().includes(query) ||
        serigrafia.toLowerCase().includes(query) || costura.toLowerCase().includes(query) ||
        familia.toLowerCase().includes(query) || tipoOrigem.toLowerCase().includes(query);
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
}
