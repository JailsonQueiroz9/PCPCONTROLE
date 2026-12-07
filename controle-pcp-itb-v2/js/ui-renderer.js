/**
 * Renderização da Interface, KPIs, Cards Mobile, Tabela Matriz PC, Modais e Drawer
 */



function updateTopBarPeriodDisplay() {
  const periodEl = document.getElementById('periodLabel');
  const prefixEl = document.getElementById('periodPrefix');
  if (prefixEl) prefixEl.textContent = "Período:";
  const currentSorted = tabDateFilters[currentTab]?.sortedDates;
  if (periodEl) {
    if (currentSorted && currentSorted.length > 0) {
      periodEl.textContent = `${currentSorted[0]} a ${currentSorted[currentSorted.length - 1]}`;
    } else {
      periodEl.textContent = "Sem datas";
    }
  }
}

function calculateAndRenderKPIs(rowsList, activeDates, isCorte = false) {
  const refDateStr = getTodayFormatted();
  const todayNum = parseDateToNumber(refDateStr);

  let totalGeral = 0;
  let dentroPrazo = 0;
  let volumeAtraso = 0;
  const activeFutureDatesSet = new Set();

  rowsList.forEach(row => {
    const rowDates = Object.keys(row.dates || {});
    rowDates.forEach(dk => {
      if (activeDates && activeDates.length > 0 && !activeDates.includes(dk)) return;
      const cell = row.dates[dk];
      const val = isCorte ? (cell ? Number(cell.saldoCorte || 0) : 0) : Number(cell || 0);
      if (val > 0) {
        totalGeral += val;
        const dNum = parseDateToNumber(dk);
        if (dNum < todayNum) {
          volumeAtraso += val;
        } else {
          dentroPrazo += val;
          activeFutureDatesSet.add(dk);
        }
      }
    });
  });

  const diasUteisFuturos = activeFutureDatesSet.size;
  const mediaNoPrazo = diasUteisFuturos > 0 ? Math.round(dentroPrazo / diasUteisFuturos) : 0;
  const mediaComAtraso = diasUteisFuturos > 0 ? Math.round(totalGeral / diasUteisFuturos) : totalGeral;

  document.getElementById('kpiTotalGeral').textContent = totalGeral.toLocaleString('pt-BR');
  document.getElementById('kpiDentroPrazo').textContent = dentroPrazo.toLocaleString('pt-BR');
  document.getElementById('kpiVolumeAtraso').textContent = volumeAtraso.toLocaleString('pt-BR');
  document.getElementById('kpiMediaProgramada').textContent = mediaNoPrazo.toLocaleString('pt-BR');
  document.getElementById('kpiMediaComAtraso').textContent = mediaComAtraso.toLocaleString('pt-BR');
  document.getElementById('kpiDiasProgramados').textContent = `${diasUteisFuturos} dias`;

  const percBadge = document.getElementById('kpiPrazoPercentBadge');
  if (percBadge) {
    const perc = totalGeral > 0 ? Math.round((dentroPrazo / totalGeral) * 100) : 100;
    percBadge.textContent = `✓ ${perc}% no prazo`;
  }

  const atrasoPill = document.getElementById('kpiAtrasoStatusPill');
  const atrasoIcon = document.getElementById('kpiAtrasoIconBox');
  if (atrasoPill && atrasoIcon) {
    if (volumeAtraso > 0) {
      atrasoPill.className = "inline-block px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800/60 text-[10px] font-bold";
      atrasoPill.textContent = "Atenção: Atrasos ativos";
      atrasoIcon.className = "w-7 h-7 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 flex items-center justify-center flex-shrink-0";
    } else {
      atrasoPill.className = "inline-block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/60 text-[10px] font-bold";
      atrasoPill.textContent = "Sem atrasos críticos";
      atrasoIcon.className = "w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center flex-shrink-0";
    }
  }
}

function renderCurrentTab() {
  updateTopBarPeriodDisplay();

  const kpiContainer = document.getElementById('kpiContainer');
  if (kpiContainer) {
    if (currentTab === 'retorno') {
      kpiContainer.classList.add('hidden');
    } else {
      kpiContainer.classList.remove('hidden');
    }
  }

  if (layoutMode === 'table') {
    renderDesktopMatrix();
    return;
  }

  if (currentTab === 'apoio') renderTabApoio();
  else if (currentTab === 'corte') renderTabCorte();
  else if (currentTab === 'serigrafia') renderTabSerigrafia();
  else if (currentTab === 'retorno') renderTabRetorno();
}

function buildSoladoCardBadge(row) {
  const solaInfo = getConsolidatedRowSola(row);
  if (solaInfo.type === 'ok') {
    return `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/90 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span><span>Solado: OK</span></span>`;
  }
  if (solaInfo.type === 'flc') {
    return `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold bg-amber-50 text-amber-700 dark:bg-amber-950/90 dark:text-amber-400 border border-amber-200 dark:border-amber-800/80"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span><span>Solado: FLC</span></span>`;
  }
  if (solaInfo.type === 'mixed') {
    return `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold bg-amber-50 text-amber-800 dark:bg-amber-950/90 dark:text-amber-300 border border-emerald-300 dark:border-amber-700"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span><span>Solado: OK / FLC</span></span>`;
  }
  if (solaInfo.text) {
    return `<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700"><span>Solado: ${solaInfo.text.toUpperCase()}</span></span>`;
  }
  return `<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">Sem Solado</span>`;
}

/**
 * RENDERIZAÇÃO MODO MATRIZ PC (TABELA CONSOLIDADA INTERATIVA)
 */
function renderDesktopMatrix() {
  const container = document.getElementById('cardsFeedContainer');
  container.className = "pb-8";

  const isCorte = (currentTab === 'corte');
  const isSerig = (currentTab === 'serigrafia');
  const isRetorno = (currentTab === 'retorno');

  const titles = {
    apoio: "Matriz Consolidada - Visão Apoio",
    corte: "Matriz Consolidada - Visão Corte",
    serigrafia: "Matriz Consolidada - Visão Serigrafia",
    retorno: "Matriz Consolidada - Retorno do Alinhamento"
  };
  document.getElementById('sectionFeedTitle').textContent = titles[currentTab] || "Matriz Consolidada";

  if (isRetorno) document.getElementById('subFilterRetorno')?.classList.remove('hidden');
  else document.getElementById('subFilterRetorno')?.classList.add('hidden');

  if (isCorte) {
    const datesList = tabDateFilters.corte.sortedDates;
    calculateAndRenderKPIs(dataCorte, datesList, true);

    if (dataCorte.length === 0) {
      container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">Nenhum registro de corte encontrado para o filtro selecionado.</div>`;
      return;
    }

    const groupsMap = new Map();
    dataCorte.forEach(r => {
      if (r.totalVolume <= 0) return;
      if (!groupsMap.has(r.apoio)) groupsMap.set(r.apoio, []);
      groupsMap.get(r.apoio).push(r);
    });
    const sortedKeys = Array.from(groupsMap.keys()).sort(compareApoioKeys);

    let thRow1 = `
  <tr class="bg-slate-900 text-white text-[10.5px] uppercase tracking-wider">
    <th rowspan="2" class="sticky-col-1 bg-slate-900 px-3 py-2 text-left border-b border-r border-slate-700 w-[72px] min-w-[72px] max-w-[72px]">Apoio</th>
    <th rowspan="2" class="sticky-col-2 bg-slate-900 px-3 py-2 text-left border-b border-r border-slate-700 min-w-[170px]">Modelo</th>
    <th rowspan="2" class="bg-slate-900 px-2.5 py-2 text-center border-b border-r border-slate-700">Serig.</th>
    <th colspan="2" class="bg-slate-800 px-2 py-1.5 text-center border-b border-r border-slate-700">Média / Dia</th>
    ${datesList.map(d => `<th colspan="2" class="bg-slate-900 px-2 py-1.5 text-center border-b border-r border-slate-700 font-excel">${d}</th>`).join('')}
    <th colspan="2" class="bg-emerald-950 px-2 py-1.5 text-center border-b border-slate-700 text-emerald-300">Total Geral</th>
  </tr>
`;

    let thRow2 = `
  <tr class="bg-slate-800 text-slate-300 text-[9.5px] uppercase">
    <th class="bg-slate-800 px-2 py-1 text-center border-b border-r border-slate-700">Auto</th>
    <th class="bg-slate-800 px-2 py-1 text-center border-b border-r border-slate-700">Man.</th>
    ${datesList.map(() => `<th class="bg-slate-800 px-2 py-1 text-center border-b border-r border-slate-700 text-emerald-400">Auto</th><th class="bg-slate-800 px-2 py-1 text-center border-b border-r border-slate-700 text-amber-400">Man.</th>`).join('')}
    <th class="bg-emerald-950 px-2 py-1 text-center border-b border-r border-slate-700 text-emerald-300">Auto</th>
    <th class="bg-emerald-950 px-2 py-1 text-center border-b border-slate-700 text-amber-300">Man.</th>
  </tr>
`;

    let tbody = "";
    const grandAutoDates = new Int32Array(datesList.length);
    const grandManDates = new Int32Array(datesList.length);
    let grandAutoAll = 0;
    let grandManAll = 0;

    sortedKeys.forEach(apoioKey => {
      const rows = groupsMap.get(apoioKey);
      const grpAutoDates = new Int32Array(datesList.length);
      const grpManDates = new Int32Array(datesList.length);
      let grpAutoSum = 0;
      let grpManSum = 0;

      rows.forEach(r => {
        let rAuto = 0, rMan = 0, dAuto = 0, dMan = 0;
        const cells = datesList.map((dk, i) => {
          const v = r.dates[dk] || { auto: 0, manual: 0 };
          rAuto += v.auto;
          rMan += v.manual;
          if (v.auto > 0) dAuto++;
          if (v.manual > 0) dMan++;
          grpAutoDates[i] += v.auto;
          grpManDates[i] += v.manual;
          grandAutoDates[i] += v.auto;
          grandManDates[i] += v.manual;

          const clickAttr = (v.auto > 0 || v.manual > 0)
            ? `onclick="openDetailSidebar('${encodeURIComponent(r.apoio)}', '${encodeURIComponent(r.modelo)}', '${dk}')" class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 font-excel cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition"`
            : `class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 font-excel text-slate-300 dark:text-slate-700"`;

          return `
            <td ${clickAttr}>${v.auto > 0 ? v.auto.toLocaleString('pt-BR') : '-'}</td>
            <td ${clickAttr}>${v.manual > 0 ? v.manual.toLocaleString('pt-BR') : '-'}</td>
          `;
        }).join('');

        grpAutoSum += rAuto;
        grpManSum += rMan;
        grandAutoAll += rAuto;
        grandManAll += rMan;

        const avgA = dAuto > 0 ? Math.round(rAuto / dAuto) : 0;
        const avgM = dMan > 0 ? Math.round(rMan / dMan) : 0;

        tbody += `
          <tr class="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition text-xs">
            <td class="sticky-col-1 bg-white dark:bg-slate-900 px-3 py-1.5 font-black text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800">${apoioKey}</td>
            <td class="sticky-col-2 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-slate-900 dark:text-white border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.modelo}</td>
            <td class="px-2.5 py-1.5 text-center text-slate-600 dark:text-slate-400 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.serig}</td>
            <td class="px-2 py-1.5 text-center font-excel text-slate-600 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">${avgA > 0 ? avgA.toLocaleString('pt-BR') : '-'}</td>
            <td class="px-2 py-1.5 text-center font-excel text-slate-600 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">${avgM > 0 ? avgM.toLocaleString('pt-BR') : '-'}</td>
            ${cells}
            <td class="px-2.5 py-1.5 text-center font-black font-excel text-emerald-600 dark:text-emerald-400 border-b border-r border-slate-200 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-950/20">${rAuto > 0 ? rAuto.toLocaleString('pt-BR') : '-'}</td>
            <td class="px-2.5 py-1.5 text-center font-black font-excel text-amber-600 dark:text-amber-400 border-b border-slate-200 dark:border-slate-800 bg-amber-50/40 dark:bg-amber-950/20">${rMan > 0 ? rMan.toLocaleString('pt-BR') : '-'}</td>
          </tr>
        `;
      });

      let subDaysA = 0, subDaysM = 0;
      const subCells = datesList.map((_, i) => {
        if (grpAutoDates[i] > 0) subDaysA++;
        if (grpManDates[i] > 0) subDaysM++;
        return `
          <td class="px-2 py-1.5 text-center font-bold font-excel border-b border-r border-slate-300 dark:border-slate-700">${grpAutoDates[i] > 0 ? grpAutoDates[i].toLocaleString('pt-BR') : ''}</td>
          <td class="px-2 py-1.5 text-center font-bold font-excel border-b border-r border-slate-300 dark:border-slate-700">${grpManDates[i] > 0 ? grpManDates[i].toLocaleString('pt-BR') : ''}</td>
        `;
      }).join('');

      const gAvgA = subDaysA > 0 ? Math.round(grpAutoSum / subDaysA) : 0;
      const gAvgM = subDaysM > 0 ? Math.round(grpManSum / subDaysM) : 0;

      tbody += `
        <tr class="bg-slate-200/80 dark:bg-slate-800/90 text-slate-900 dark:text-white text-xs font-extrabold">
          <td colspan="2" class="sticky-col-1 bg-slate-200 dark:bg-slate-800 px-3 py-1.5 border-b border-r border-slate-300 dark:border-slate-700">Subtotal ${apoioKey}</td>
          <td class="px-2 py-1.5 border-b border-r border-slate-300 dark:border-slate-700"></td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-300 dark:border-slate-700">${gAvgA > 0 ? gAvgA.toLocaleString('pt-BR') : ''}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-300 dark:border-slate-700">${gAvgM > 0 ? gAvgM.toLocaleString('pt-BR') : ''}</td>
          ${subCells}
          <td class="px-2.5 py-1.5 text-center font-excel text-emerald-700 dark:text-emerald-300 border-b border-r border-slate-300 dark:border-slate-700">${grpAutoSum.toLocaleString('pt-BR')}</td>
          <td class="px-2.5 py-1.5 text-center font-excel text-amber-700 dark:text-amber-300 border-b border-slate-300 dark:border-slate-700">${grpManSum.toLocaleString('pt-BR')}</td>
        </tr>
      `;
    });

    let gDaysA = 0, gDaysM = 0;
    const grandCells = datesList.map((_, i) => {
      if (grandAutoDates[i] > 0) gDaysA++;
      if (grandManDates[i] > 0) gDaysM++;
      return `
        <td class="px-2 py-2 text-center font-black font-excel border-r border-slate-700">${grandAutoDates[i] > 0 ? grandAutoDates[i].toLocaleString('pt-BR') : ''}</td>
        <td class="px-2 py-2 text-center font-black font-excel border-r border-slate-700">${grandManDates[i] > 0 ? grandManDates[i].toLocaleString('pt-BR') : ''}</td>
      `;
    }).join('');

    const totAvgA = gDaysA > 0 ? Math.round(grandAutoAll / gDaysA) : 0;
    const totAvgM = gDaysM > 0 ? Math.round(grandManAll / gDaysM) : 0;

    container.innerHTML = `
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div class="desktop-matrix-wrapper">
          <table class="desktop-matrix-table">
            <thead>${thRow1}${thRow2}</thead>
            <tbody>
              ${tbody}
              <tr class="bg-slate-900 text-white text-xs font-black">
                <td colspan="2" class="sticky-col-1 bg-slate-900 px-3 py-2 border-r border-slate-700">TOTAL GERAL CORTE</td>
                <td class="px-2 py-2 border-r border-slate-700"></td>
                <td class="px-2 py-2 text-center font-excel border-r border-slate-700">${totAvgA.toLocaleString('pt-BR')}</td>
                <td class="px-2 py-2 text-center font-excel border-r border-slate-700">${totAvgM.toLocaleString('pt-BR')}</td>
                ${grandCells}
                <td class="px-2.5 py-2 text-center font-excel text-emerald-400 border-r border-slate-700">${grandAutoAll.toLocaleString('pt-BR')}</td>
                <td class="px-2.5 py-2 text-center font-excel text-amber-400">${grandManAll.toLocaleString('pt-BR')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  // MATRIZ PARA APOIO, SERIGRAFIA E RETORNO
  let firstColLabel = "Apoio";
  let dataset = dataApoio;
  let datesList = tabDateFilters.apoio.sortedDates;

  if (isSerig) {
    firstColLabel = "Serigrafia";
    dataset = dataSerigrafia;
    datesList = tabDateFilters.serigrafia.sortedDates;
  } else if (isRetorno) {
    firstColLabel = "Apoio";
    dataset = dataRetorno;
    if (retornoFilterMode === 'ENF') dataset = dataset.filter(r => r.tipoOrigem === 'ENF');
    else if (retornoFilterMode === 'SERIG') dataset = dataset.filter(r => r.tipoOrigem === 'SERIG');
    datesList = tabDateFilters.retorno.sortedDates;
  }

  if (!isRetorno) {
    calculateAndRenderKPIs(dataset, datesList, false);
  }

  if (dataset.length === 0) {
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">Nenhum registro encontrado para o filtro selecionado.</div>`;
    return;
  }

  const groupsMap = new Map();
  dataset.forEach(r => {
    if (r.totalVolume <= 0) return;
    const gKey = isSerig ? r.serigrafia : r.apoio;
    if (!groupsMap.has(gKey)) groupsMap.set(gKey, []);
    groupsMap.get(gKey).push(r);
  });
  const sortedKeys = Array.from(groupsMap.keys()).sort(compareApoioKeys);

const thead = `
    <tr class="bg-slate-900 text-white text-[10px] uppercase tracking-wider">
      <th class="sticky-col-1 bg-slate-900 px-3 py-2.5 text-left border-b border-r border-slate-700 w-[72px] min-w-[72px] max-w-[72px]">${firstColLabel}</th>
      <th class="sticky-col-2 bg-slate-900 px-3 py-2.5 text-left border-b border-r border-slate-700 min-w-[175px]">Modelo</th>
      ${isRetorno ? '<th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Origem</th>' : ''}
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Sup.</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Giro Ap.</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Máq.Freq</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Pss.Apoio</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Serig.</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Giro Ser.</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Pint.</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Máq.Prog</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">K.Prog</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">K.Cost</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Costura</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Pss.Cost</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Mont.</th>
      <th class="bg-slate-900 px-2 py-2.5 text-center border-b border-r border-slate-700">Pss.Mont</th>
      <th class="bg-slate-900 px-2.5 py-2.5 text-center border-b border-r border-slate-700">Solado</th>
      <th class="bg-slate-900 px-2.5 py-2.5 text-left border-b border-r border-slate-700">Família</th>
      ${datesList.map(d => `<th class="bg-slate-900 px-2.5 py-2.5 text-center border-b border-r border-slate-700 font-excel whitespace-nowrap">${d}</th>`).join('')}
      <th class="bg-blue-950 px-3 py-2.5 text-center border-b border-slate-700 text-blue-300">Total Geral</th>
    </tr>
  `;

  let tbody = "";
  let grandTotal = 0;
  const grandDateSums = new Int32Array(datesList.length);
  const fixedColSpan = isRetorno ? 19 : 18;

  sortedKeys.forEach(gKey => {
    const rows = groupsMap.get(gKey);
    const groupDateSums = new Int32Array(datesList.length);
    let groupTotal = 0;

    rows.forEach(r => {
      let rowSum = 0;
      const dateCells = datesList.map((dk, i) => {
        const val = r.dates[dk] || 0;
        if (val > 0) {
          rowSum += val;
          groupDateSums[i] += val;
          grandDateSums[i] += val;

          const solaDia = getSolaStatusForDate(r, dk);
          let cellBg = "hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-900 dark:text-white";
          if (solaDia === 'ok') cellBg = "bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 hover:brightness-95";
          else if (solaDia === 'flc') cellBg = "bg-amber-100/80 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 hover:brightness-95";

          const targetKey = isSerig ? r.serigrafia : r.apoio;
          return `<td onclick="openDetailSidebar('${encodeURIComponent(targetKey)}', '${encodeURIComponent(r.modelo)}', '${dk}')" title="Clique para ver ordens (${dk})" class="px-2.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 font-bold font-excel cursor-pointer transition ${cellBg}">${val.toLocaleString('pt-BR')}</td>`;
        }
        return `<td class="px-2.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 font-excel">-</td>`;
      }).join('');

      groupTotal += rowSum;
      grandTotal += rowSum;

      const solaInfo = getConsolidatedRowSola(r);
      let solaBadge = `<span class="text-slate-400">---</span>`;
      if (solaInfo.type === 'ok') solaBadge = `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 font-extrabold text-[10px]">OK</span>`;
      else if (solaInfo.type === 'flc') solaBadge = `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 font-extrabold text-[10px]">FLC</span>`;
      else if (solaInfo.type === 'mixed') solaBadge = `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 font-extrabold text-[10px]">OK/FLC</span>`;
      else if (solaInfo.text) solaBadge = `<span class="font-bold text-[10px] uppercase">${solaInfo.text}</span>`;

      const origemCell = isRetorno
        ? `<td class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800"><span class="px-1.5 py-0.5 rounded text-[9.5px] font-black ${r.tipoOrigem === 'SERIG' ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'}">${r.tipoOrigem || 'ENF'}</span></td>`
        : '';

tbody += `
        <tr class="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition text-xs">
          <td class="sticky-col-1 bg-white dark:bg-slate-900 px-3 py-1.5 font-black text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap w-[72px] min-w-[72px] max-w-[72px] truncate">${gKey}</td>
          <td class="sticky-col-2 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-slate-900 dark:text-white border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.modelo}</td>
          ${origemCell}
          <td class="px-2 py-1.5 text-center font-excel text-amber-700 dark:text-amber-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.supermercado > 0 ? r.supermercado.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-indigo-700 dark:text-indigo-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.giroApoio > 0 ? r.giroApoio.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.freq || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.pessApoio || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.serigrafia || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-purple-600 dark:text-purple-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.serigGiro > 0 ? r.serigGiro.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-slate-600 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800">${r.pintores || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.maqProg || '1'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-blue-600 dark:text-blue-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.kanbanProg > 0 ? r.kanbanProg.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-emerald-600 dark:text-emerald-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.kanbanCost > 0 ? r.kanbanCost.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.costura || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-slate-600 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800">${r.pessCos || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-cyan-600 dark:text-cyan-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.montagem || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-slate-600 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800">${r.pessMont || '0'}</td>
          <td class="px-2.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${solaBadge}</td>
          <td class="px-2.5 py-1.5 text-left text-slate-600 dark:text-slate-400 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.familia || ''}</td>
          ${dateCells}
          <td class="px-3 py-1.5 text-center font-black font-excel text-blue-600 dark:text-blue-400 border-b border-slate-200 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20">${rowSum.toLocaleString('pt-BR')}</td>
        </tr>
      `;
    });

    const subCells = datesList.map((_, i) => `<td class="px-2.5 py-1.5 text-center font-bold font-excel border-b border-r border-slate-300 dark:border-slate-700">${groupDateSums[i] > 0 ? groupDateSums[i].toLocaleString('pt-BR') : ''}</td>`).join('');

    tbody += `
      <tr class="bg-slate-200/80 dark:bg-slate-800/90 text-slate-900 dark:text-white text-xs font-extrabold">
        <td colspan="2" class="sticky-col-1 bg-slate-200 dark:bg-slate-800 px-3 py-1.5 border-b border-r border-slate-300 dark:border-slate-700">Subtotal ${gKey}</td>
        <td colspan="${fixedColSpan - 2}" class="px-2 py-1.5 border-b border-r border-slate-300 dark:border-slate-700"></td>
        ${subCells}
        <td class="px-3 py-1.5 text-center font-excel text-blue-700 dark:text-blue-300 border-b border-slate-300 dark:border-slate-700">${groupTotal.toLocaleString('pt-BR')}</td>
      </tr>
    `;
  });

  const grandCells = datesList.map((_, i) => `<td class="px-2.5 py-2 text-center font-black font-excel border-r border-slate-700">${grandDateSums[i] > 0 ? grandDateSums[i].toLocaleString('pt-BR') : ''}</td>`).join('');

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      <div class="desktop-matrix-wrapper">
        <table class="desktop-matrix-table">
          <thead>${thead}</thead>
          <tbody>
            ${tbody}
            <tr class="bg-slate-900 text-white text-xs font-black">
              <td colspan="2" class="sticky-col-1 bg-slate-900 px-3 py-2 border-r border-slate-700">TOTAL GERAL</td>
              <td colspan="${fixedColSpan - 2}" class="px-2 py-2 border-r border-slate-700"></td>
              ${grandCells}
              <td class="px-3 py-2 text-center font-excel text-blue-400">${grandTotal.toLocaleString('pt-BR')}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/**
 * RENDERIZAÇÃO MODO CARDS (MOBILE / GRID RESPONSIVO)
 */
function renderTabApoio() {
  document.getElementById('sectionFeedTitle').textContent = "Sequenciamento na Programação";
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  const currentDates = tabDateFilters.apoio.sortedDates;
  calculateAndRenderKPIs(dataApoio, currentDates, false);

  const container = document.getElementById('cardsFeedContainer');
  container.className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-16";

  if (dataApoio.length === 0) {
    container.className = "pb-16";
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">Nenhum registro encontrado.</div>`;
    return;
  }

  container.innerHTML = dataApoio.map(row => {
    let chips = [];
    let count = 0;
    currentDates.forEach(dk => {
      const v = row.dates[dk];
      if (v && v > 0) {
        count++;
        const solaDia = getSolaStatusForDate(row, dk);
        let chipStyle = "bg-slate-50 active:bg-blue-100 border-slate-200 dark:bg-slate-950/80 dark:active:bg-blue-600/30 dark:border-slate-800";
        let badgeSola = "";

        if (solaDia === 'ok') {
          chipStyle = "bg-emerald-50/90 border-emerald-400 dark:bg-emerald-950/50 dark:border-emerald-600";
          badgeSola = `<span class="text-[8.5px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase block">SOLA OK</span>`;
        } else if (solaDia === 'flc') {
          chipStyle = "bg-amber-50/90 border-amber-400 dark:bg-amber-950/50 dark:border-amber-600";
          badgeSola = `<span class="text-[8.5px] font-extrabold text-amber-700 dark:text-amber-400 uppercase block">SOLA FLC</span>`;
        }

        chips.push(`
          <button onclick="openDetailSidebar('${encodeURIComponent(row.apoio)}', '${encodeURIComponent(row.modelo)}', '${dk}')" class="flex-shrink-0 ${chipStyle} border active:scale-95 transition rounded-xl px-3 py-1.5 text-center cursor-pointer min-w-[66px]">
            <span class="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">${dk}</span>
            <span class="text-xs font-black text-slate-900 dark:text-white font-excel block">${v.toLocaleString('pt-BR')}</span>
            ${badgeSola}
          </button>
        `);
      }
    });

    const soladoBadge = buildSoladoCardBadge(row);

    return `
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 relative overflow-hidden shadow-xs flex flex-col justify-between">
        <div class="absolute top-0 left-0 right-0 h-1 bg-blue-600"></div>

        <div>
          <div class="flex items-start justify-between gap-2 mb-3 pt-0.5">
            <div class="space-y-1">
              <div class="flex items-center flex-wrap gap-2">
                <span class="px-2.5 py-0.5 rounded-md text-[10.5px] font-black bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100 tracking-wide">APOIO ${row.apoio}</span>
                <span class="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Família: <strong class="text-slate-800 dark:text-white">${row.familia}</strong></span>
              </div>
              <h2 class="text-[15px] font-black text-slate-900 dark:text-white tracking-tight leading-snug pt-0.5">${row.modelo}</h2>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="flex items-baseline justify-end space-x-1">
                <span class="text-xl font-black text-blue-600 dark:text-blue-400 font-excel">${row.totalVolume.toLocaleString('pt-BR')}</span>
                <span class="text-[10.5px] font-bold text-slate-400">prs</span>
              </div>
              <div class="mt-1">${soladoBadge}</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mb-3">
            <div class="bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pess. Apoio</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel">${row.pessApoio}</span>
            </div>
            <div class="bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Freq</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel">${row.freq}</span>
            </div>
            <div class="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-amber-800 dark:text-amber-300">Supermercado</span>
              <span class="text-xs font-black text-amber-700 dark:text-amber-400 font-excel">${row.supermercado.toLocaleString('pt-BR')}</span>
            </div>
            <div class="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/50 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300">Giro Apoio</span>
              <span class="text-xs font-black text-indigo-700 dark:text-indigo-400 font-excel">${row.giroApoio.toLocaleString('pt-BR')}</span>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-1 py-2.5 px-1.5 bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800/80 rounded-xl mb-3 text-center">
            <div>
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">SERIGRAFIA</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.serigrafia}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pintores} pint.</span>
              <span class="text-[9.5px] font-bold text-purple-600 dark:text-purple-400 block">Giro: ${row.serigGiro.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">COSTURA</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.costura}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pessCos} pess.</span>
              <span class="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 block">K: ${row.kanbanCost.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">MÁQ. PROG</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.maqProg}</span>
              <span class="text-[9.5px] font-bold text-blue-600 dark:text-blue-400 block mt-1">K.Prog: ${row.kanbanProg.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">MONTAGEM</span>
              <span class="text-xs font-black text-cyan-600 dark:text-cyan-400 font-excel mt-0.5 block">${row.montagem}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pessMont} pess.</span>
            </div>
          </div>
        </div>

        <div>
          <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] mb-2">
            <div class="flex items-center space-x-1.5">
              <svg class="w-3.5 h-3.5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              <span class="font-bold text-slate-800 dark:text-slate-200">Programação Diária</span>
              <span class="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300 text-[9.5px] font-extrabold">${count} dias</span>
            </div>
            <div class="text-[10.5px] text-slate-500 dark:text-slate-400">
              Total: <strong class="text-slate-900 dark:text-white font-excel">${row.totalVolume.toLocaleString('pt-BR')} prs</strong>
            </div>
          </div>

          <div class="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            ${chips.join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTabCorte() {
  document.getElementById('sectionFeedTitle').textContent = "Balanço de Corte Ativo";
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  const currentDates = tabDateFilters.corte.sortedDates;
  calculateAndRenderKPIs(dataCorte, currentDates, true);

  const container = document.getElementById('cardsFeedContainer');
  container.className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-16";

  if (dataCorte.length === 0) {
    container.className = "pb-16";
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">Nenhum registro de corte encontrado.</div>`;
    return;
  }

  container.innerHTML = dataCorte.map(row => {
    let chips = [];
    let count = 0;
    currentDates.forEach(dk => {
      const v = row.dates[dk];
      const valorChip = v ? (v.saldoCorte > 0 ? v.saldoCorte : v.total) : 0;
      if (v && valorChip > 0) {
        count++;
        chips.push(`
          <button onclick="openDetailSidebar('${encodeURIComponent(row.apoio)}', '${encodeURIComponent(row.modelo)}', '${dk}')" class="flex-shrink-0 bg-slate-50 active:bg-emerald-100 border border-slate-200 dark:bg-slate-950/80 dark:active:bg-emerald-950/40 dark:border-slate-800 active:scale-95 transition rounded-xl px-2.5 py-1.5 text-center cursor-pointer min-w-[72px]">
            <span class="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">${dk}</span>
            <span class="text-xs font-black text-slate-900 dark:text-white font-excel block">${valorChip.toLocaleString('pt-BR')}</span>
            <span class="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold block">A:${v.auto}|M:${v.manual}</span>
          </button>
        `);
      }
    });

    return `
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 relative overflow-hidden shadow-xs flex flex-col justify-between">
        <div class="absolute top-0 left-0 right-0 h-1 bg-emerald-600"></div>
        <div>
          <div class="flex items-start justify-between gap-2 mb-3 pt-0.5">
            <div class="space-y-1">
              <div class="flex items-center flex-wrap gap-2">
                <span class="px-2.5 py-0.5 rounded-md text-[10.5px] font-black bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100 tracking-wide">APOIO ${row.apoio}</span>
                <span class="px-2 py-0.5 rounded-md text-[9.5px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/80">${row.status}</span>
              </div>
              <h2 class="text-[15px] font-black text-slate-900 dark:text-white tracking-tight leading-snug pt-0.5">${row.modelo}</h2>
              <span class="text-[11px] text-slate-500 dark:text-slate-400">Serigrafia: <strong class="text-slate-800 dark:text-white">${row.serig}</strong></span>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="flex items-baseline justify-end space-x-1">
                <span class="text-xl font-black text-emerald-600 dark:text-emerald-400 font-excel">${row.totalVolume.toLocaleString('pt-BR')}</span>
                <span class="text-[10.5px] font-bold text-slate-400">prs</span>
              </div>
              <div class="text-[9.5px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">Total a Cortar</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mb-3">
            <div class="bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">Corte Auto</span>
              <span class="text-xs font-black text-emerald-700 dark:text-emerald-400 font-excel">${row.totalAuto.toLocaleString('pt-BR')} prs</span>
            </div>
            <div class="bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-amber-800 dark:text-amber-300">Corte Manual</span>
              <span class="text-xs font-black text-amber-700 dark:text-amber-400 font-excel">${row.totalManual.toLocaleString('pt-BR')} prs</span>
            </div>
          </div>
        </div>

        <div>
          <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] mb-2">
            <div class="flex items-center space-x-1.5">
              <svg class="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              <span class="font-bold text-slate-800 dark:text-slate-200">Programação de Corte</span>
              <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300 text-[9.5px] font-extrabold">${count} dias</span>
            </div>
            <div class="text-[10.5px] text-slate-500 dark:text-slate-400">
              Saldo: <strong class="text-slate-900 dark:text-white font-excel">${row.totalSaldoCorte.toLocaleString('pt-BR')} prs</strong>
            </div>
          </div>

          <div class="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            ${chips.join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTabSerigrafia() {
  document.getElementById('sectionFeedTitle').textContent = "Linhas de Serigrafia";
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  const currentDates = tabDateFilters.serigrafia.sortedDates;
  calculateAndRenderKPIs(dataSerigrafia, currentDates, false);

  const container = document.getElementById('cardsFeedContainer');
  container.className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-16";

  if (dataSerigrafia.length === 0) {
    container.className = "pb-16";
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">Nenhum registro de serigrafia encontrado.</div>`;
    return;
  }

  container.innerHTML = dataSerigrafia.map(row => {
    let chips = [];
    let count = 0;
    currentDates.forEach(dk => {
      const v = row.dates[dk];
      if (v && v > 0) {
        count++;
        const solaDia = getSolaStatusForDate(row, dk);
        let chipStyle = "bg-slate-50 active:bg-purple-100 border-slate-200 dark:bg-slate-950/80 dark:active:bg-purple-950/40 dark:border-slate-800";
        let badgeSola = "";

        if (solaDia === 'ok') {
          chipStyle = "bg-emerald-50/90 border-emerald-400 dark:bg-emerald-950/50 dark:border-emerald-600";
          badgeSola = `<span class="text-[8.5px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase block">SOLA OK</span>`;
        } else if (solaDia === 'flc') {
          chipStyle = "bg-amber-50/90 border-amber-400 dark:bg-amber-950/50 dark:border-amber-600";
          badgeSola = `<span class="text-[8.5px] font-extrabold text-amber-700 dark:text-amber-400 uppercase block">SOLA FLC</span>`;
        }

        chips.push(`
          <button onclick="openDetailSidebar('${encodeURIComponent(row.serigrafia)}', '${encodeURIComponent(row.modelo)}', '${dk}')" class="flex-shrink-0 ${chipStyle} border active:scale-95 transition rounded-xl px-3 py-1.5 text-center cursor-pointer min-w-[66px]">
            <span class="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">${dk}</span>
            <span class="text-xs font-black text-slate-900 dark:text-white font-excel block">${v.toLocaleString('pt-BR')}</span>
            ${badgeSola}
          </button>
        `);
      }
    });

    return `
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 relative overflow-hidden shadow-xs flex flex-col justify-between">
        <div class="absolute top-0 left-0 right-0 h-1 bg-purple-600"></div>
        <div>
          <div class="flex items-start justify-between gap-2 mb-3 pt-0.5">
            <div class="space-y-1">
              <div class="flex items-center flex-wrap gap-2">
                <span class="px-2.5 py-0.5 rounded-md text-[10.5px] font-black bg-purple-900 text-white dark:bg-purple-950 dark:text-purple-200 tracking-wide">SERIG ${row.serigrafia}</span>
                <span class="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Apoio: <strong class="text-slate-900 dark:text-white">${row.apoio}</strong></span>
              </div>
              <h2 class="text-[15px] font-black text-slate-900 dark:text-white tracking-tight leading-snug pt-0.5">${row.modelo}</h2>
              <div class="text-[10.5px] text-slate-500 dark:text-slate-400">Cor: <span class="text-slate-800 dark:text-slate-200 font-bold">${row.cor}</span></div>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="flex items-baseline justify-end space-x-1">
                <span class="text-xl font-black text-purple-600 dark:text-purple-400 font-excel">${row.totalVolume.toLocaleString('pt-BR')}</span>
                <span class="text-[10.5px] font-bold text-slate-400">prs</span>
              </div>
              <div class="text-[9.5px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">${row.pintores} Pintores</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mb-3">
            <div class="bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pess. Apoio</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel">${row.pessApoio}</span>
            </div>
            <div class="bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Freq</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel">${row.freq}</span>
            </div>
            <div class="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-amber-800 dark:text-amber-300">Supermercado</span>
              <span class="text-xs font-black text-amber-700 dark:text-amber-400 font-excel">${row.supermercado.toLocaleString('pt-BR')}</span>
            </div>
            <div class="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/50 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300">Giro Apoio</span>
              <span class="text-xs font-black text-indigo-700 dark:text-indigo-400 font-excel">${row.giroApoio.toLocaleString('pt-BR')}</span>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-1 py-2.5 px-1.5 bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800/80 rounded-xl mb-3 text-center">
            <div>
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">SERIGRAFIA</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.serigrafia}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pintores} pint.</span>
              <span class="text-[9.5px] font-bold text-purple-600 dark:text-purple-400 block">Giro: ${row.serigGiro.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">COSTURA</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.costura}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pessCos} pess.</span>
              <span class="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 block">K: ${row.kanbanCost.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">MÁQ. PROG</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.maqProg}</span>
              <span class="text-[9.5px] font-bold text-blue-600 dark:text-blue-400 block mt-1">K.Prog: ${row.kanbanProg.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">MONTAGEM</span>
              <span class="text-xs font-black text-cyan-600 dark:text-cyan-400 font-excel mt-0.5 block">${row.montagem}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pessMont} pess.</span>
            </div>
          </div>
        </div>

        <div>
          <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] mb-2">
            <div class="flex items-center space-x-1.5">
              <svg class="w-3.5 h-3.5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              <span class="font-bold text-slate-800 dark:text-slate-200">Datas Programadas</span>
              <span class="px-2 py-0.5 rounded-md bg-purple-50 text-purple-600 dark:bg-purple-950/70 dark:text-purple-300 text-[9.5px] font-extrabold">${count} dias</span>
            </div>
            <div class="text-[10.5px] text-slate-500 dark:text-slate-400">
              Total: <strong class="text-slate-900 dark:text-white font-excel">${row.totalVolume.toLocaleString('pt-BR')} prs</strong>
            </div>
          </div>

          <div class="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            ${chips.join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTabRetorno() {
  document.getElementById('sectionFeedTitle').textContent = "Retorno do Alinhamento";
  document.getElementById('subFilterRetorno')?.classList.remove('hidden');

  let filteredList = dataRetorno;
  if (retornoFilterMode === 'ENF') {
    filteredList = filteredList.filter(r => r.tipoOrigem === 'ENF');
  } else if (retornoFilterMode === 'SERIG') {
    filteredList = filteredList.filter(r => r.tipoOrigem === 'SERIG');
  }

  const currentDates = tabDateFilters.retorno.sortedDates;
  const container = document.getElementById('cardsFeedContainer');
  container.className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-16";

  if (filteredList.length === 0) {
    container.className = "pb-16";
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">Nenhum retorno encontrado.</div>`;
    return;
  }

  container.innerHTML = filteredList.map(row => {
    let chips = [];
    let count = 0;
    currentDates.forEach(dk => {
      const v = row.dates[dk];
      if (v && v > 0) {
        count++;
        const solaDia = getSolaStatusForDate(row, dk);
        let chipStyle = "bg-slate-50 active:bg-teal-100 border-slate-200 dark:bg-slate-950/80 dark:active:bg-teal-600/30 dark:border-slate-800";
        let badgeSola = "";

        if (solaDia === 'ok') {
          chipStyle = "bg-emerald-50/90 border-emerald-400 dark:bg-emerald-950/50 dark:border-emerald-600";
          badgeSola = `<span class="text-[8.5px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase block">SOLA OK</span>`;
        } else if (solaDia === 'flc') {
          chipStyle = "bg-amber-50/90 border-amber-400 dark:bg-amber-950/50 dark:border-amber-600";
          badgeSola = `<span class="text-[8.5px] font-extrabold text-amber-700 dark:text-amber-400 uppercase block">SOLA FLC</span>`;
        }

        chips.push(`
          <button onclick="openDetailSidebar('${encodeURIComponent(row.apoio)}', '${encodeURIComponent(row.modelo)}', '${dk}')" class="flex-shrink-0 ${chipStyle} border active:scale-95 transition rounded-xl px-3 py-1.5 text-center cursor-pointer min-w-[66px]">
            <span class="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">${dk}</span>
            <span class="text-xs font-black text-slate-900 dark:text-white font-excel block">${v.toLocaleString('pt-BR')}</span>
            ${badgeSola}
          </button>
        `);
      }
    });

    const badgeTipo = (row.tipoOrigem === 'SERIG')
      ? `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800">SERIG</span>`
      : `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300 dark:border-teal-800">ENF</span>`;

    const soladoBadge = buildSoladoCardBadge(row);

    return `
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 relative overflow-hidden shadow-xs flex flex-col justify-between">
        <div class="absolute top-0 left-0 right-0 h-1 bg-teal-600"></div>
        <div>
          <div class="flex items-start justify-between gap-2 mb-3 pt-0.5">
            <div class="space-y-1">
              <div class="flex items-center flex-wrap gap-2">
                <span class="px-2.5 py-0.5 rounded-md text-[10.5px] font-black bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100 tracking-wide">APOIO ${row.apoio}</span>
                ${badgeTipo}
                <span class="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Família: <strong class="text-slate-800 dark:text-white">${row.familia}</strong></span>
              </div>
              <h2 class="text-[15px] font-black text-slate-900 dark:text-white tracking-tight leading-snug pt-0.5">${row.modelo}</h2>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="flex items-baseline justify-end space-x-1">
                <span class="text-xl font-black text-teal-600 dark:text-teal-400 font-excel">${row.totalVolume.toLocaleString('pt-BR')}</span>
                <span class="text-[10.5px] font-bold text-slate-400">prs</span>
              </div>
              <div class="mt-1">${soladoBadge}</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mb-3">
            <div class="bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pess. Apoio</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel">${row.pessApoio}</span>
            </div>
            <div class="bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Freq</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel">${row.freq}</span>
            </div>
            <div class="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-amber-800 dark:text-amber-300">Supermercado</span>
              <span class="text-xs font-black text-amber-700 dark:text-amber-400 font-excel">${row.supermercado.toLocaleString('pt-BR')}</span>
            </div>
            <div class="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/50 rounded-xl px-3 py-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300">Giro Apoio</span>
              <span class="text-xs font-black text-indigo-700 dark:text-indigo-400 font-excel">${row.giroApoio.toLocaleString('pt-BR')}</span>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-1 py-2.5 px-1.5 bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800/80 rounded-xl mb-3 text-center">
            <div>
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">SERIGRAFIA</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.serigrafia}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pintores} pint.</span>
              <span class="text-[9.5px] font-bold text-purple-600 dark:text-purple-400 block">Giro: ${row.serigGiro.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">COSTURA</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.costura}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pessCos} pess.</span>
              <span class="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 block">K: ${row.kanbanCost.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">MÁQ. PROG</span>
              <span class="text-xs font-black text-slate-900 dark:text-white font-excel mt-0.5 block">${row.maqProg}</span>
              <span class="text-[9.5px] font-bold text-blue-600 dark:text-blue-400 block mt-1">K.Prog: ${row.kanbanProg.toLocaleString('pt-BR')}</span>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-800 px-0.5">
              <span class="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">MONTAGEM</span>
              <span class="text-xs font-black text-cyan-600 dark:text-cyan-400 font-excel mt-0.5 block">${row.montagem}</span>
              <span class="text-[9.5px] text-slate-500 font-medium block mt-0.5">${row.pessMont} pess.</span>
            </div>
          </div>
        </div>

        <div>
          <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] mb-2">
            <div class="flex items-center space-x-1.5">
              <svg class="w-3.5 h-3.5 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              <span class="font-bold text-slate-800 dark:text-slate-200">Datas de Retorno</span>
              <span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300 text-[9.5px] font-extrabold">${count} dias</span>
            </div>
            <div class="text-[10.5px] text-slate-500 dark:text-slate-400">
              Total: <strong class="text-slate-900 dark:text-white font-excel">${row.totalVolume.toLocaleString('pt-BR')} prs</strong>
            </div>
          </div>

          <div class="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            ${chips.join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function openDetailSidebar(encodedApoio, encodedModelo, dateKey) {
  const apoio = decodeURIComponent(encodedApoio);
  const modelo = decodeURIComponent(encodedModelo);
  let targetRecords = [];

  let currentSource = dataApoio;
  if (currentTab === 'corte') currentSource = dataCorte;
  else if (currentTab === 'serigrafia') currentSource = dataSerigrafia;
  else if (currentTab === 'retorno') currentSource = dataRetorno;

  const targetEntry = currentSource.find(r => (r.apoio === apoio || r.serigrafia === apoio) && r.modelo === modelo);
  if (targetEntry && targetEntry.recordsByDate[dateKey]) {
    targetRecords = targetEntry.recordsByDate[dateKey];
  } else {
    targetRecords = rawApiRecords.filter(item => {
      let itemDate = extractItemDate(item, currentTab);
      const itemMod = String(item.MODELO || item.NOME_PRODUTO || '').trim();
      return itemDate === dateKey && itemMod === modelo;
    });
  }

  document.getElementById('sbSubheader').textContent = `Data: ${dateKey} • Apoio: ${apoio}`;
  document.getElementById('sbModelo').textContent = modelo;

  let sumTotal = 0;
  const listContainer = document.getElementById('sbOrdersList');
  listContainer.innerHTML = '';

  if (targetRecords.length === 0) {
    listContainer.innerHTML = `<div class="p-8 text-center text-slate-500 text-xs">Nenhuma ordem detalhada encontrada.</div>`;
  } else {
    targetRecords.forEach((item, index) => {
      let qty = 0;
      if (currentTab === 'corte') {
        const sCorte = getSaldoCorte(item);
        qty = sCorte > 0 ? sCorte : (parseNumericValue(item.CORTE_AUTO) + parseNumericValue(item.CORTE_MANUAL));
      } else if (currentTab === 'serigrafia') {
        qty = getSerigQty(item);
      } else {
        qty = getItemQty(item);
      }
      sumTotal += qty;

      const ordem = item.ORDEM || item.ORDEM_PRODUCAO || item.NUM_ORDEM || item.OP || `OP-${index + 1}`;
      const semana = item.SEMANA || item.SEM || '---';
      const lote = item.LOTE || item.NUM_LOTE || '---';
      const descricao = item.DESCRICAO || item.NOME_PRODUTO || modelo;
      const cor = item.COR || item.DESC_COR || 'Não informada';
      const embarque = getStrictCleanDate(item.DATA_EMBARQUE || item.EMBARQUE) || item.DATA_EMBARQUE || item.EMBARQUE || '---';

      const soladoRaw = String(item.SOLA || item.SOLADO || item.DESC_SOLA || '').trim();
      const soladoLower = soladoRaw.toLowerCase();
      const temSolado = soladoRaw !== '' && soladoRaw !== '---' && soladoLower !== '#n/a';
      let soladoBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">Não informado</span>`;
      if (temSolado) {
        if (soladoLower === 'flc') {
          soladoBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-300 dark:border-amber-800">FLC (${soladoRaw})</span>`;
        } else {
          soladoBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">Sim (${soladoRaw})</span>`;
        }
      }

      listContainer.insertAdjacentHTML('beforeend', `
        <div class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-3.5 space-y-2">
          <div class="flex items-center justify-between">
            <div class="flex items-center flex-wrap gap-1">
              <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:border dark:border-blue-800/60 font-mono text-[11px] font-bold dark:text-blue-300">OP: ${ordem}</span>
              <span class="text-[10px] text-slate-600 dark:text-slate-400 font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-1.5 py-0.5 rounded">Sem: ${semana}</span>
              <span class="text-[10px] text-slate-600 dark:text-slate-400 font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-1.5 py-0.5 rounded">Lote: ${lote}</span>
            </div>
            <span class="font-black text-slate-900 dark:text-white text-xs font-excel">${qty.toLocaleString('pt-BR')} prs</span>
          </div>
          <div class="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <div><span class="text-[10px] uppercase font-bold text-slate-400">Descrição:</span> ${descricao}</div>
            <div class="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Cor:</span> ${cor}</div>
              <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Embarque:</span> ${embarque}</div>
            </div>
            <div class="pt-1.5 flex items-center justify-between border-t border-slate-200 dark:border-slate-800/80 mt-1">
              <span class="text-[10px] uppercase font-bold text-slate-400">Solado:</span>
              ${soladoBadge}
            </div>
          </div>
        </div>
      `);
    });
  }

  document.getElementById('sbTotalQtd').textContent = `${sumTotal.toLocaleString('pt-BR')} prs`;
  const sidebar = document.getElementById('detailSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  backdrop.classList.remove('hidden');
  setTimeout(() => {
    sidebar.classList.remove('translate-y-full', 'lg:translate-x-full');
  }, 10);
}

function closeDetailSidebar() {
  const sidebar = document.getElementById('detailSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  sidebar.classList.add('translate-y-full', 'lg:translate-x-full');
  setTimeout(() => backdrop.classList.add('hidden'), 300);
}

function openDateModal() {
  const modal = document.getElementById('dateModal');
  const title = document.getElementById('modalDateTitle');
  const inputs = document.getElementById('modalDateInputs');
  const currentTabDates = tabDateFilters[currentTab].allDates;

  const tabNames = { apoio: 'Apoio Almox', corte: 'Visão Corte', serigrafia: 'Serigrafia', retorno: 'Retorno' };
  title.textContent = `Filtrar Período (${tabNames[currentTab] || ''})`;
  const curStart = tabDateFilters[currentTab].start;
  const curEnd = tabDateFilters[currentTab].end;
  inputs.innerHTML = `
    <div>
      <label class="text-slate-500 dark:text-slate-400 block mb-1">De:</label>
      <select id="modalDateStart" class="w-full bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2.5 font-bold text-slate-900 dark:text-white focus:outline-none">
        <option value="">Início (${currentTabDates[0] || '---'})</option>
        ${currentTabDates.map(d => `<option value="${d}" ${d === curStart ? 'selected' : ''}>${d}</option>`).join('')}
      </select>
    </div>
    <div>
      <label class="text-slate-500 dark:text-slate-400 block mb-1">Até:</label>
      <select id="modalDateEnd" class="w-full bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2.5 font-bold text-slate-900 dark:text-white focus:outline-none">
        <option value="">Fim (${currentTabDates[currentTabDates.length - 1] || '---'})</option>
        ${currentTabDates.map(d => `<option value="${d}" ${d === curEnd ? 'selected' : ''}>${d}</option>`).join('')}
      </select>
    </div>
  `;
  modal.classList.remove('hidden');
}

function closeDateModal() {
  document.getElementById('dateModal').classList.add('hidden');
}

function updateStatus(color, text) {
  const badge = document.getElementById('statusBadge');
  const dot = document.getElementById('statusDot');
  const label = document.getElementById('statusText');

  if (!badge || !dot || !label) return;

  if (color === 'amber') {
    badge.className = "inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/80 dark:text-amber-400 dark:border-amber-800/80 transition-colors";
    dot.className = "w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping";
    label.textContent = text || "Sincronizando...";
  } else if (color === 'emerald') {
    badge.className = "inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-400 dark:border-emerald-800/80 transition-colors";
    dot.className = "w-1.5 h-1.5 rounded-full bg-emerald-500";
    label.textContent = "On";
  } else {
    badge.className = "inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/80 dark:text-rose-400 dark:border-rose-800/80 transition-colors";
    dot.className = "w-1.5 h-1.5 rounded-full bg-rose-500";
    label.textContent = "Off";
  }
}
