/**
 * Funções Utilitárias, Parsing e Extração de Campos
 */

function parseNumericValue(raw) {
  if (raw === undefined || raw === null) return 0;
  if (typeof raw === 'number') return !isNaN(raw) && raw > 0 ? raw : 0;
  const str = String(raw).trim();
  if (!str) return 0;
  const normalized = (str.includes(',') && str.includes('.'))
    ? str.replace(/\./g, '').replace(',', '.')
    : str.replace(',', '.');
  const n = Number(normalized);
  return !isNaN(n) && n > 0 ? n : 0;
}

function getStrictCleanDate(val) {
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  if (!str || str === "---" || str.toLowerCase() === "null" || str.toLowerCase() === "undefined") return null;

  if (str.includes("T") && !isNaN(Date.parse(str))) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const day = String(d.getUTCDate()).padStart(2, '0');
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      const year = String(d.getUTCFullYear()).slice(-2);
      return `${day}/${month}/${year}`;
    }
  }

  const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymdMatch) {
    const year = ymdMatch[1].slice(-2);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
    }
  }

  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    let year = dmyMatch[3] ? dmyMatch[3].slice(-2) : String(new Date().getFullYear()).slice(-2);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
    }
  }

  if (/^\d{12,14}$/.test(str)) {
    const d = new Date(Number(str));
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = String(d.getFullYear()).slice(-2);
      return `${day}/${month}/${year}`;
    }
  }
  return null;
}

function parseDateToNumber(dStr) {
  if (!dStr) return 0;
  const p = dStr.split('/').map(Number);
  const day = p[0] || 0;
  const month = p[1] || 0;
  let year = p[2] !== undefined ? p[2] : (new Date().getFullYear() % 100);
  if (year < 100) year += 2000;
  return (year * 10000) + (month * 100) + day;
}

function getTodayFormatted() {
  const today = new Date();
  const d = String(today.getDate()).padStart(2, '0');
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const y = String(today.getFullYear()).slice(-2);
  return `${d}/${m}/${y}`;
}

function compareApoioKeys(a, b) {
  const numA = parseInt(String(a || '').replace(/\D/g, ''), 10) || 0;
  const numB = parseInt(String(b || '').replace(/\D/g, ''), 10) || 0;
  if (numA !== numB) {
    return sortDescending ? (numA - numB) : (numB - numA);
  }
  return String(a || '').localeCompare(String(b || ''), undefined, { numeric: true });
}

function getLinhaApoioAlmox(item) {
  if (!item) return '';
  const directKeys = ['LINHA_APOIO_ALMOX', 'LINHA APOIO ALMOX', 'LINHAAPOIOALMOX'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return String(item[k]).trim();
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'LINHAAPOIOALMOX') {
      return String(item[key] || '').trim();
    }
  }
  return '';
}

function getSolaStatusForDate(row, dk) {
  const recs = (row.recordsByDate && row.recordsByDate[dk]) || [];
  let hasOk = false;
  let hasFlc = false;

  recs.forEach(item => {
    const s = String(item.SOLA || item.SOLADO || '').trim().toLowerCase();
    if (s === 'flc') hasFlc = true;
    else if (s === 'ok') hasOk = true;
  });

  if (hasFlc) return 'flc';
  if (hasOk) return 'ok';
  return '';
}

function getConsolidatedRowSola(row) {
  const statuses = new Set();
  const byDate = row.recordsByDate || {};

  Object.keys(byDate).forEach(dk => {
    (byDate[dk] || []).forEach(item => {
      const s = String(item.SOLA || item.SOLADO || '').trim().toLowerCase();
      if (s && s !== '---' && s !== '#n/a') {
        statuses.add(s);
      }
    });
  });

  if (statuses.size === 0 && row.sola && row.sola !== '---' && row.sola.toLowerCase() !== '#n/a') {
    statuses.add(row.sola.toLowerCase());
  }

  const hasOk = statuses.has('ok');
  const hasFlc = statuses.has('flc');

  if (hasOk && hasFlc) return { text: 'ok / flc', type: 'mixed' };
  if (hasFlc) return { text: 'flc', type: 'flc' };
  if (hasOk) return { text: 'ok', type: 'ok' };

  const first = Array.from(statuses)[0] || '';
  return { text: first, type: '' };
}

function extractItemDate(item, tab) {
  if (!item) return null;

  if (tab === 'corte') {
    const keys = ['DATA_CORTE', 'DATA CORTE', 'DATA_DO_CORTE', 'CORTE_DATA', 'DT_CORTE'];
    for (const k of keys) {
      if (item[k]) {
        const d = getStrictCleanDate(item[k]);
        if (d) return d;
      }
    }
    return null;
  }

  if (tab === 'serigrafia') {
    const keys = ['DATA_SERIG', 'DATA SERIG', 'DATASERIG'];
    for (const k of keys) {
      if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
        const d = getStrictCleanDate(item[k]);
        if (d) return d;
      }
    }
    for (const k in item) {
      const norm = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_]/g, '');
      if (norm === 'DATASERIG') {
        const d = getStrictCleanDate(item[k]);
        if (d) return d;
      }
    }
    return null;
  }

  if (tab === 'retorno') {
    const keys = ['RETORNO_ALINHAMENTO', 'RETORNO ALINHAMENTO'];
    for (const k of keys) {
      if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
        const d = getStrictCleanDate(item[k]);
        if (d) return d;
      }
    }
    for (const k in item) {
      const norm = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_]/g, '');
      if (norm === 'RETORNOALINHAMENTO') {
        const d = getStrictCleanDate(item[k]);
        if (d) return d;
      }
    }
    return null;
  }

  const originalKeys = ['DATA_ORIGINAL', 'DATA ORIGINAL', 'DATAORIGINAL'];
  for (const k of originalKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      const d = getStrictCleanDate(item[k]);
      if (d) return d;
    }
  }
  for (const k in item) {
    const norm = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_]/g, '');
    if (norm === 'DATAORIGINAL') {
      const d = getStrictCleanDate(item[k]);
      if (d) return d;
    }
  }
  return null;
}

function getTipoRetorno(item) {
  if (!item) return '';
  let rawMaterial = '';
  const directKeys = ['TIPO_DE_MATERIAL', 'TIPO DE MATERIAL', 'TIPODEMATERIAL'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      rawMaterial = String(item[k]).trim().toUpperCase();
      break;
    }
  }
  if (!rawMaterial) {
    for (const key in item) {
      const normKey = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_]/g, '');
      if (normKey === 'TIPODEMATERIAL') {
        rawMaterial = String(item[key] || '').trim().toUpperCase();
        break;
      }
    }
  }
  if (rawMaterial.includes('ENF')) return 'ENF';
  if (rawMaterial.includes('SERIG')) return 'SERIG';
  return rawMaterial;
}

function getMaqProg(item) {
  if (!item) return '1';
  const candidates = ['MÁQ._PROG', 'MÁQ_PROG', 'MAQ._PROG', 'MAQ_PROG', 'QT._MÁQ._P.', 'QT_MÁQ._P.'];
  for (const key of candidates) {
    if (item[key] !== undefined && item[key] !== null && String(item[key]).trim() !== '') {
      return String(item[key]).trim();
    }
  }
  return '1';
}

function getItemQty(item) {
  if (!item) return 0;
  const keys = ['QTD_PROGRAMADA', 'QTD._APOIO', 'QTD_APOIO', 'QTD. APOIO', 'QTD_A_CORTAR'];
  for (const k of keys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      const n = parseNumericValue(item[k]);
      if (n > 0) return n;
    }
  }
  return 0;
}

function getSerigQty(item) {
  if (!item) return 0;
  const directKeys = ['SERIG_SALDO', 'SERIG SALDO', 'Serig Saldo', 'Serig_Saldo', 'SERIGSALDO'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return parseNumericValue(item[k]);
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'SERIGSALDO') {
      return parseNumericValue(item[key]);
    }
  }
  return 0;
}

function getSerigGiro(item) {
  if (!item) return 0;
  const directKeys = ['Serig_Giro', 'SERIG_GIRO', 'SERIG GIRO', 'Serig Giro', 'SERIGGIRO'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return parseNumericValue(item[k]);
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'SERIGGIRO') {
      return parseNumericValue(item[key]);
    }
  }
  return 0;
}

function getSaldoCorte(item) {
  if (!item) return 0;
  const directKeys = ['Saldo_Cort.', 'SALDO_CORT.', 'SALDO_CORT', 'Saldo_Cort', 'SALDO CORT.', 'SALDO CORT'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return parseNumericValue(item[k]);
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'SALDOCORT') {
      return parseNumericValue(item[key]);
    }
  }
  return 0;
}

function getKanbanCostProg(item) {
  if (!item) return 0;
  return parseNumericValue(item["KANBAN_COST_PROG"]);
}

function getKanbanCostAbast(item) {
  if (!item) return 0;
  return parseNumericValue(item["QT_ABAST_COST_9_(BASE_AGRUP)"]);
}

function getSupermercado(item) {
  if (!item) return 0;
  return parseNumericValue(item["SUPERMERCADO"]);
}

function getPessApoio(item) {
  if (!item) return '0';
  const directKeys = ['PESSOAS', 'PESS._APOIO', 'PESS_APOIO', 'PESS. APOIO', 'PESSAPOIO'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return String(item[k]).trim();
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'PESSOAS' || norm === 'PESSAPOIO') {
      return String(item[key] || '').trim();
    }
  }
  return '0';
}

function getValorApoioComFallback(item) {
  if (!item) return 0;

  const almoxKeys = ['ALMOX', 'Almox', 'QTD_ALMOX', 'QTD._ALMOX', 'QTD. ALMOX'];
  let almoxEncontrado = false;
  let valAlmox = 0;

  for (const k of almoxKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      almoxEncontrado = true;
      valAlmox = parseNumericValue(item[k]);
      break;
    }
  }

  if (!almoxEncontrado) {
    for (const key in item) {
      const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
      if (norm === 'ALMOX' || norm === 'QTDALMOX') {
        almoxEncontrado = true;
        valAlmox = parseNumericValue(item[key]);
        break;
      }
    }
  }

  if (valAlmox === 0) {
    const giroApoioKeys = ['Giro_Apoio', 'GIRO_APOIO', 'GIRO APOIO', 'Giro Apoio', 'GIROAPOIO'];
    for (const k of giroApoioKeys) {
      if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
        const parsed = parseNumericValue(item[k]);
        if (parsed > 0) return parsed;
      }
    }

    for (const key in item) {
      const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
      if (norm === 'GIROAPOIO') {
        const parsed = parseNumericValue(item[key]);
        if (parsed > 0) return parsed;
      }
    }
  }

  return 0;
}

function isValidCorteRecord(item) {
  if (!item) return false;
  const cAuto = parseNumericValue(item.CORTE_AUTO);
  const cManual = parseNumericValue(item.CORTE_MANUAL);
  if ((cAuto + cManual) <= 0) return false;
  const statusCandidates = [
    item.STATUS_CORTE,
    item.STATUS_SERIG_E_CORTE,
    item.STATUS_DA_OPERAÇÃO,
    item.STATUS_DA_OPERACAO,
    item.STATUS_DA_OPERAÇÃO_042
  ];
  const validStatuses = ["FALTA CORTAR", "GIRO DE CORTE"];
  return statusCandidates.some(st => {
    if (!st) return false;
    return validStatuses.includes(String(st).trim().toUpperCase());
  });
}

function getFlexibleField(item, candidates) {
  if (!item) return '---';
  for (const k of candidates) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return String(item[k]).trim();
    }
  }
  const normTargets = candidates.map(c =>
    c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '')
  );
  for (const key in item) {
    const normKey = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (normTargets.includes(normKey) && item[key] !== undefined && item[key] !== null && String(item[key]).trim() !== '') {
      return String(item[key]).trim();
    }
  }
  return '---';
}

function initResizableColumns(tableSelector = '.desktop-matrix-table') {
  const table = document.querySelector(tableSelector);
  if (!table) return;

  const firstHeaderRow = table.querySelector('thead tr:first-child');
  if (!firstHeaderRow) return;

  // Conta o total real de colunas considerando colSpan
  const topHeaders = Array.from(firstHeaderRow.children);
  let totalCols = 0;
  topHeaders.forEach(th => totalCols += (th.colSpan || 1));

  // Cria ou reutiliza <colgroup> para o table-layout: fixed obedecer qualquer largura mínima
  let colgroup = table.querySelector('colgroup');
  if (!colgroup) {
    colgroup = document.createElement('colgroup');
    for (let i = 0; i < totalCols; i++) {
      const col = document.createElement('col');
      colgroup.appendChild(col);
    }
    table.insertBefore(colgroup, table.firstChild);
  }

  const cols = Array.from(colgroup.children);
  let colCursor = 0;

  topHeaders.forEach((th) => {
    const span = th.colSpan || 1;
    const startColIdx = colCursor;
    colCursor += span;

    // Aplica largura inicial (respeitando style.width do cabeçalho) ou salva pelo usuário
    for (let c = startColIdx; c < startColIdx + span; c++) {
      const savedW = customColumnWidths[`${currentTab}_c_${c}`];
      if (savedW && cols[c]) {
        cols[c].style.width = `${savedW}px`;
      } else if (cols[c] && !cols[c].style.width) {
        const explicitW = parseInt(th.style.width, 10);
        const naturalW = explicitW > 0
          ? Math.round(explicitW / span)
          : Math.max(54, Math.min(260, Math.round(th.offsetWidth / span)));
        cols[c].style.width = `${naturalW}px`;
      }
    }

    if (th.querySelector('.col-resizer')) return;

    const resizer = document.createElement('div');
    resizer.className = 'col-resizer';
    resizer.title = 'Arraste para alargar ou encolher a coluna';

    resizer.addEventListener('click', (e) => e.stopPropagation());

    resizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const startX = e.pageX;
      const startWidths = [];
      for (let c = startColIdx; c < startColIdx + span; c++) {
        startWidths.push(cols[c] ? cols[c].getBoundingClientRect().width : 70);
      }
      const totalStartW = startWidths.reduce((a, b) => a + b, 0);

      resizer.classList.add('resizing');
      document.body.style.cursor = 'col-resize';

      const onMouseMove = (moveEvent) => {
        const delta = moveEvent.pageX - startX;
        const newTotalW = Math.max(28 * span, totalStartW + delta);
        const ratio = newTotalW / totalStartW;

        for (let i = 0; i < span; i++) {
          const cIdx = startColIdx + i;
          const w = Math.max(28, Math.round(startWidths[i] * ratio));
          if (cols[cIdx]) cols[cIdx].style.width = `${w}px`;
          customColumnWidths[`${currentTab}_c_${cIdx}`] = w;
        }

        // Atualiza posição sticky da 2ª coluna fixa caso a 1ª (Apoio) seja encolhida/alargada
        if (cols[0]) {
          const firstColW = cols[0].getBoundingClientRect().width;
          table.querySelectorAll('.sticky-col-2').forEach(el => {
            el.style.left = `${firstColW}px`;
          });
        }
      };

      const onMouseUp = () => {
        resizer.classList.remove('resizing');
        document.body.style.cursor = '';
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });

    th.appendChild(resizer);
  });

  // Garante alinhamento inicial da 2ª coluna fixa
  if (cols[0]) {
    const firstColW = cols[0].getBoundingClientRect().width;
    table.querySelectorAll('.sticky-col-2').forEach(el => {
      el.style.left = `${firstColW}px`;
    });
  }
}

function getQtdApoioOnly(item) {
  if (!item) return 0;
  const directKeys = ['QTD._APOIO', 'QTD_APOIO', 'QTD. APOIO', 'Qtd._Apoio', 'Qtd_Apoio', 'Qtd. Apoio', 'QTDAPOIO'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      const n = parseNumericValue(item[k]);
      if (n > 0) return n;
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'QTDAPOIO') {
      const n = parseNumericValue(item[key]);
      if (n > 0) return n;
    }
  }
  return 0;
}

function getProdCosturaQty(item) {
  if (!item) return 0;
  const directKeys = ['Prod_Costura', 'PROD_COSTURA', 'PROD COSTURA', 'Prod Costura', 'PROD._COSTURA', 'PROD. COSTURA', 'PRODCOSTURA'];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return parseNumericValue(item[k]);
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'PRODCOSTURA') {
      return parseNumericValue(item[key]);
    }
  }
  return 0;
}

function getProdMontagemQty(item) {
  if (!item) return 0;
  const directKeys = [
    'Prod._Monta.', 'PROD._MONTA.', 'PROD_MONTA', 'Prod._Monta', 'PROD._MONTA',
    'PROD. MONTA.', 'PROD. MONTA', 'Prod. Monta.', 'Prod. Monta', 'PRODMONTA',
    'PROD_MONTAGEM', 'PROD._MONTAGEM', 'SALDO_MONTA', 'SALDO_MONTAGEM', 'QTD_MONTAGEM', 'QTD._MONTA.'
  ];
  for (const k of directKeys) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      const val = parseNumericValue(item[k]);
      if (val > 0) return val;
    }
  }
  for (const key in item) {
    const norm = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\s_\.]/g, '');
    if (norm === 'PRODMONTA' || norm === 'PRODMONTAGEM' || norm === 'SALDOMONTA' || norm === 'SALDOMONTAGEM' || norm === 'QTDMONTAGEM' || norm === 'QTDMONTA') {
      const val = parseNumericValue(item[key]);
      if (val > 0) return val;
    }
  }
  return 0;
}
