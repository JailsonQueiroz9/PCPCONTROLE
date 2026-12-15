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

function syncKpiRowLayout(isCorte) {
  const container = document.getElementById('kpiContainer');
  const hero = document.getElementById('kpiCardHero');
  const atraso = document.getElementById('kpiCardAtraso');
  const media = document.getElementById('kpiCardMedia');
  const verificada = document.getElementById('kpiCardVerificada');
  const cAuto = document.getElementById('kpiCardCorteAuto');
  const cPonte = document.getElementById('kpiCardCortePonte');
  if (!container || !hero) return;

  const baseCard = "bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800/90 border rounded-2xl p-3 flex flex-col justify-between shadow-xs min-w-0";

  if (isCorte) {
    // 6 cards iguais lado a lado em 1 única linha no desktop
    container.className = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 no-print";
    hero.className = "lg:col-span-1 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl p-3 text-white shadow-md shadow-blue-900/15 relative overflow-hidden flex flex-col justify-between min-w-0";
    atraso.className = `lg:col-span-1 ${baseCard}`;
    media.className = `lg:col-span-1 ${baseCard}`;
    verificada.className = `lg:col-span-1 ${baseCard}`;
    if (cAuto) cAuto.className = `lg:col-span-1 ${baseCard} relative overflow-hidden`;
    if (cPonte) cPonte.className = `lg:col-span-1 ${baseCard} relative overflow-hidden`;
  } else {
    // 4 cards proporcionais lado a lado em 1 única linha nas demais abas
    container.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 no-print";
    hero.className = "sm:col-span-2 lg:col-span-4 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl p-3 text-white shadow-md shadow-blue-900/15 relative overflow-hidden flex flex-col justify-between min-w-0";
    atraso.className = `lg:col-span-3 ${baseCard}`;
    media.className = `lg:col-span-2 ${baseCard}`;
    verificada.className = `lg:col-span-3 ${baseCard}`;
    if (cAuto) cAuto.className = "hidden";
    if (cPonte) cPonte.className = "hidden";
  }
}

function calculateAndRenderKPIs(rowsList, activeDates, isCorte = false) {
  const refDateStr = getTodayFormatted();
  const todayNum = parseDateToNumber(refDateStr);

  let totalGeral = 0;
  let dentroPrazo = 0;
  let volumeAtraso = 0;
  let totalCorteAuto = 0;
  let totalCortePonte = 0;
  const activeFutureDatesSet = new Set();

  rowsList.forEach(row => {
    const rowDates = Object.keys(row.dates || {});
    rowDates.forEach(dk => {
      if (activeDates && activeDates.length > 0 && !activeDates.includes(dk)) return;
      const cell = row.dates[dk];
      const val = isCorte ? (cell ? Number(cell.saldoCorte || 0) : 0) : Number(cell || 0);
      const dNum = parseDateToNumber(dk);

      if (isCorte && cell) {
        const cAuto = Number(cell.auto || 0);
        const cMan = Number(cell.manual || 0);
        totalCorteAuto += cAuto;
        totalCortePonte += cMan;
        if ((cAuto > 0 || cMan > 0) && dNum >= todayNum) {
          activeFutureDatesSet.add(dk);
        }
      }

      if (val > 0) {
        totalGeral += val;
        if (dNum < todayNum) {
          volumeAtraso += val;
        } else {
          dentroPrazo += val;
          activeFutureDatesSet.add(dk);
        }
      }
    });
  });

  // Dias úteis apenas de hoje para frente (dNum >= todayNum)
  const diasUteisFuturos = activeFutureDatesSet.size;
  const mediaNoPrazo = diasUteisFuturos > 0 ? Math.round(dentroPrazo / diasUteisFuturos) : 0;
  const mediaComAtraso = diasUteisFuturos > 0 ? Math.round(totalGeral / diasUteisFuturos) : totalGeral;

  document.getElementById('kpiTotalGeral').textContent = totalGeral.toLocaleString('pt-BR');
  document.getElementById('kpiDentroPrazo').textContent = dentroPrazo.toLocaleString('pt-BR');
  document.getElementById('kpiVolumeAtraso').textContent = volumeAtraso.toLocaleString('pt-BR');
  document.getElementById('kpiMediaProgramada').textContent = mediaNoPrazo.toLocaleString('pt-BR');
  document.getElementById('kpiMediaComAtraso').textContent = mediaComAtraso.toLocaleString('pt-BR');
  document.getElementById('kpiDiasProgramados').textContent = `${diasUteisFuturos} dias`;

  // Ativa o grid de 6 colunas em 1 linha na Visão Corte ou 4 colunas nas demais abas
  syncKpiRowLayout(isCorte);

  if (isCorte) {
    const mediaAuto = diasUteisFuturos > 0 ? (totalCorteAuto / diasUteisFuturos) : totalCorteAuto;
    const mediaPonte = diasUteisFuturos > 0 ? (totalCortePonte / diasUteisFuturos) : totalCortePonte;

    const elMediaAuto = document.getElementById('kpiMediaCorteAuto');
    const elTotAuto = document.getElementById('kpiTotalCorteAuto');
    const elFormAuto = document.getElementById('kpiFormulaCorteAuto');
    if (elMediaAuto) elMediaAuto.textContent = mediaAuto.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (elTotAuto) elTotAuto.textContent = totalCorteAuto.toLocaleString('pt-BR');
    if (elFormAuto) elFormAuto.textContent = `${totalCorteAuto.toLocaleString('pt-BR')} ÷ ${diasUteisFuturos} dias`;

    const elMediaPonte = document.getElementById('kpiMediaCortePonte');
    const elTotPonte = document.getElementById('kpiTotalCortePonte');
    const elFormPonte = document.getElementById('kpiFormulaCortePonte');
    if (elMediaPonte) elMediaPonte.textContent = mediaPonte.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (elTotPonte) elTotPonte.textContent = totalCortePonte.toLocaleString('pt-BR');
    if (elFormPonte) elFormPonte.textContent = `${totalCortePonte.toLocaleString('pt-BR')} ÷ ${diasUteisFuturos} dias`;
  }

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
    if (currentTab === 'retorno' || currentTab === 'planoCorte' || currentTab === 'entregaMes' || currentTab === 'programacao') {
      kpiContainer.classList.add('hidden');
    } else {
      kpiContainer.classList.remove('hidden');
    }
  }

  // Exibe as caixas seletoras de Apoio/Modelo e Status Abastecido no Plano de Corte e Meses na Entrega do Mês
  const selectorWrapper = document.getElementById('apoioModeloSelectorWrapper');
  const abastecidoSelectorWrapper = document.getElementById('planoCorteAbastecidoSelectorWrapper');
  const monthSelectorWrapper = document.getElementById('entregaMesMonthSelectorWrapper');
  const searchInputWrapper = document.getElementById('searchInput')?.parentElement;

  if (selectorWrapper) {
    if (currentTab === 'planoCorte') {
      selectorWrapper.classList.remove('hidden');
    } else {
      selectorWrapper.classList.add('hidden');
      document.getElementById('apoioModeloDropdown')?.classList.add('hidden');
    }
  }

  if (abastecidoSelectorWrapper) {
    if (currentTab === 'planoCorte') {
      abastecidoSelectorWrapper.classList.remove('hidden');
    } else {
      abastecidoSelectorWrapper.classList.add('hidden');
      document.getElementById('planoCorteAbastecidoDropdown')?.classList.add('hidden');
    }
  }

  if (monthSelectorWrapper) {
    if (currentTab === 'entregaMes') {
      monthSelectorWrapper.classList.remove('hidden');
    } else {
      monthSelectorWrapper.classList.add('hidden');
      document.getElementById('entregaMesMonthDropdown')?.classList.add('hidden');
    }
  }

  const progBrandWrapper = document.getElementById('programacaoBrandFilterWrapper');
  if (progBrandWrapper) {
    if (currentTab === 'programacao') progBrandWrapper.classList.remove('hidden');
    else progBrandWrapper.classList.add('hidden');
  }

  if (searchInputWrapper) {
    searchInputWrapper.className = (currentTab === 'planoCorte' || currentTab === 'entregaMes' || currentTab === 'programacao')
      ? "relative flex-1 sm:w-72 z-20"
      : "relative flex-1 sm:w-96 z-20";
  }

  if (currentTab === 'entregaMes') {
    renderTabEntregaMes();
    return;
  }

  if (currentTab === 'programacao') {
    renderTabProgramacao();
    return;
  }

  if (layoutMode === 'table') {
    renderDesktopMatrix();
    return;
  }

  if (currentTab === 'apoio') renderTabApoio();
  else if (currentTab === 'corte') renderTabCorte();
  else if (currentTab === 'serigrafia') renderTabSerigrafia();
  else if (currentTab === 'retorno') renderTabRetorno();
  else if (currentTab === 'planoCorte') renderTabPlanoCorteCards();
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
  container.className = "pb-1";

  if (currentTab === 'planoCorte') {
    renderPlanoCorteMatrix(container);
    return;
  }

  const isCorte = (currentTab === 'corte');
  const isSerig = (currentTab === 'serigrafia');
  const isRetorno = (currentTab === 'retorno');

  const titles = {
    apoio: "Visão Apoio",
    corte: "Visão Corte",
    serigrafia: "Visão Serigrafia",
    retorno: "Retorno do Alinhamento"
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
        <th rowspan="2" class="sticky-col-1 bg-slate-900 px-3 py-2 text-left border-b border-r border-slate-700 min-w-[72px]">Apoio</th>
        <th rowspan="2" class="sticky-col-2 bg-slate-900 px-3 py-2 text-left border-b border-r border-slate-700 min-w-[170px]">Modelo</th>
        <th rowspan="2" class="px-2.5 py-2 text-center border-b border-r border-slate-700">Serig.</th>
        <th colspan="2" class="px-2 py-1.5 text-center border-b border-r border-slate-700 bg-slate-800">Média / Dia</th>
        ${datesList.map(d => `<th colspan="2" class="px-2 py-1.5 text-center border-b border-r border-slate-700 font-excel">${d}</th>`).join('')}
        <th colspan="2" class="px-2 py-1.5 text-center border-b border-slate-700 bg-emerald-950 text-emerald-300">Total Geral</th>
      </tr>
    `;

    let thRow2 = `
      <tr class="bg-slate-800 text-slate-300 text-[9.5px] uppercase">
        <th class="px-2 py-1 text-center border-b border-r border-slate-700">Auto</th>
        <th class="px-2 py-1 text-center border-b border-r border-slate-700">Man.</th>
        ${datesList.map(() => `<th class="px-2 py-1 text-center border-b border-r border-slate-700 text-emerald-400">Auto</th><th class="px-2 py-1 text-center border-b border-r border-slate-700 text-amber-400">Man.</th>`).join('')}
        <th class="px-2 py-1 text-center border-b border-r border-slate-700 bg-emerald-950/70 text-emerald-300">Auto</th>
        <th class="px-2 py-1 text-center border-b border-slate-700 bg-emerald-950/70 text-amber-300">Man.</th>
      </tr>
    `;

    const todayNumCorte = parseDateToNumber(getTodayFormatted());
    const diasUteisFuturosCorte = datesList.filter(dk => parseDateToNumber(dk) >= todayNumCorte).length;
    const totalDiasUteisCorte = diasUteisFuturosCorte > 0 ? diasUteisFuturosCorte : datesList.length;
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
        let rAuto = 0, rMan = 0;
        const cells = datesList.map((dk, i) => {
          const v = r.dates[dk] || { auto: 0, manual: 0 };
          rAuto += v.auto;
          rMan += v.manual;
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

        const avgA = totalDiasUteisCorte > 0 ? Math.round(rAuto / totalDiasUteisCorte) : 0;
        const avgM = totalDiasUteisCorte > 0 ? Math.round(rMan / totalDiasUteisCorte) : 0;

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

      const subCells = datesList.map((_, i) => {
        return `
          <td class="px-2 py-1.5 text-center font-bold font-excel border-b border-r border-slate-300 dark:border-slate-700">${grpAutoDates[i] > 0 ? grpAutoDates[i].toLocaleString('pt-BR') : ''}</td>
          <td class="px-2 py-1.5 text-center font-bold font-excel border-b border-r border-slate-300 dark:border-slate-700">${grpManDates[i] > 0 ? grpManDates[i].toLocaleString('pt-BR') : ''}</td>
        `;
      }).join('');

      const gAvgA = totalDiasUteisCorte > 0 ? Math.round(grpAutoSum / totalDiasUteisCorte) : 0;
      const gAvgM = totalDiasUteisCorte > 0 ? Math.round(grpManSum / totalDiasUteisCorte) : 0;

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

    const grandCells = datesList.map((_, i) => {
      return `
        <td class="px-2 py-2 text-center font-black font-excel border-r border-slate-700">${grandAutoDates[i] > 0 ? grandAutoDates[i].toLocaleString('pt-BR') : ''}</td>
        <td class="px-2 py-2 text-center font-black font-excel border-r border-slate-700">${grandManDates[i] > 0 ? grandManDates[i].toLocaleString('pt-BR') : ''}</td>
      `;
    }).join('');

    const totAvgA = totalDiasUteisCorte > 0 ? Math.round(grandAutoAll / totalDiasUteisCorte) : 0;
    const totAvgM = totalDiasUteisCorte > 0 ? Math.round(grandManAll / totalDiasUteisCorte) : 0;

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
    initResizableColumns();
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

  const todayNumMatrix = parseDateToNumber(getTodayFormatted());
  const futureDateFlags = datesList.map(dk => parseDateToNumber(dk) >= todayNumMatrix);
  const diasUteisFuturosMatrix = futureDateFlags.filter(Boolean).length;
  const divisorDiasUteis = diasUteisFuturosMatrix > 0 ? diasUteisFuturosMatrix : datesList.length;

  const thead = `
    <tr class="bg-slate-900 text-white text-[10px] uppercase tracking-wider">
      <th class="sticky-col-1 bg-slate-900 px-3 py-2.5 text-left border-b border-r border-slate-700 min-w-[72px]">${firstColLabel}</th>
      <th class="sticky-col-2 bg-slate-900 px-3 py-2.5 text-left border-b border-r border-slate-700 min-w-[175px]">Modelo</th>
      ${isRetorno ? '<th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Origem</th>' : ''}
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">P.Apoio</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Freq</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Sup.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Giro Ap.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Serig.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Giro Ser.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Costura</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">K.Cost</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Máq.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700">Mont.</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700">Solado</th>
      <th class="px-2.5 py-2.5 text-left border-b border-r border-slate-700">Família</th>
      ${datesList.map(d => `<th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 font-excel whitespace-nowrap">${d}</th>`).join('')}
      <th class="px-3 py-2.5 text-center border-b border-r border-slate-700 bg-blue-950 text-blue-300">Total Geral</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 bg-emerald-950 text-emerald-300 leading-tight" title="Média Diária (Volume no prazo ÷ dias úteis)">Média<br>Diária</th>
      <th class="px-2.5 py-2.5 text-center border-b border-slate-700 bg-purple-950 text-purple-300 leading-tight" title="Média c/ Atraso (Volume total ÷ dias úteis)">Média<br>c/ Atraso</th>
    </tr>
  `;

  let tbody = "";
  let grandTotal = 0;
  let grandTotalPrazo = 0;
  const grandDateSums = new Int32Array(datesList.length);
  const fixedColSpan = isRetorno ? 15 : 14;

  sortedKeys.forEach(gKey => {
    const rows = groupsMap.get(gKey);
    const groupDateSums = new Int32Array(datesList.length);
    let groupTotal = 0;
    let groupTotalPrazo = 0;

    rows.forEach(r => {
      let rowSum = 0;
      let rowPrazoSum = 0;
      const dateCells = datesList.map((dk, i) => {
        const val = r.dates[dk] || 0;
        if (val > 0) {
          rowSum += val;
          if (futureDateFlags[i]) rowPrazoSum += val;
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
      groupTotalPrazo += rowPrazoSum;
      grandTotal += rowSum;
      grandTotalPrazo += rowPrazoSum;

      const rowMediaDiaria = divisorDiasUteis > 0 ? Math.round(rowPrazoSum / divisorDiasUteis) : 0;
      const rowMediaComAtraso = divisorDiasUteis > 0 ? Math.round(rowSum / divisorDiasUteis) : rowSum;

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
          <td class="sticky-col-1 bg-white dark:bg-slate-900 px-3 py-1.5 font-black text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${gKey}</td>
          <td class="sticky-col-2 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-slate-900 dark:text-white border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.modelo}</td>
          ${origemCell}
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.pessApoio || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.freq || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-amber-700 dark:text-amber-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.supermercado > 0 ? r.supermercado.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-indigo-700 dark:text-indigo-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.giroApoio > 0 ? r.giroApoio.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.serigrafia || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-purple-600 dark:text-purple-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.serigGiro > 0 ? r.serigGiro.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.costura || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-emerald-600 dark:text-emerald-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.kanbanCost > 0 ? r.kanbanCost.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.maqProg || '1'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-cyan-600 dark:text-cyan-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.montagem || '---'}</td>
          <td class="px-2.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${solaBadge}</td>
          <td class="px-2.5 py-1.5 text-left text-slate-600 dark:text-slate-400 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.familia || ''}</td>
          ${dateCells}
          <td class="px-3 py-1.5 text-center font-black font-excel text-blue-600 dark:text-blue-400 border-b border-r border-slate-200 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20">${rowSum.toLocaleString('pt-BR')}</td>
          <td class="px-2.5 py-1.5 text-center font-bold font-excel text-emerald-700 dark:text-emerald-400 border-b border-r border-slate-200 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-950/20">${rowMediaDiaria > 0 ? rowMediaDiaria.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2.5 py-1.5 text-center font-bold font-excel text-purple-700 dark:text-purple-400 border-b border-slate-200 dark:border-slate-800 bg-purple-50/40 dark:bg-purple-950/20">${rowMediaComAtraso > 0 ? rowMediaComAtraso.toLocaleString('pt-BR') : '-'}</td>
        </tr>
      `;
    });

    const subCells = datesList.map((_, i) => `<td class="px-2.5 py-1.5 text-center font-bold font-excel border-b border-r border-slate-300 dark:border-slate-700">${groupDateSums[i] > 0 ? groupDateSums[i].toLocaleString('pt-BR') : ''}</td>`).join('');
    const groupMediaDiaria = divisorDiasUteis > 0 ? Math.round(groupTotalPrazo / divisorDiasUteis) : 0;
    const groupMediaComAtraso = divisorDiasUteis > 0 ? Math.round(groupTotal / divisorDiasUteis) : groupTotal;

    tbody += `
      <tr class="bg-slate-200/80 dark:bg-slate-800/90 text-slate-900 dark:text-white text-xs font-extrabold">
        <td colspan="2" class="sticky-col-1 bg-slate-200 dark:bg-slate-800 px-3 py-1.5 border-b border-r border-slate-300 dark:border-slate-700">Subtotal ${gKey}</td>
        <td colspan="${fixedColSpan - 2}" class="px-2 py-1.5 border-b border-r border-slate-300 dark:border-slate-700"></td>
        ${subCells}
        <td class="px-3 py-1.5 text-center font-excel text-blue-700 dark:text-blue-300 border-b border-r border-slate-300 dark:border-slate-700">${groupTotal.toLocaleString('pt-BR')}</td>
        <td class="px-2.5 py-1.5 text-center font-excel text-emerald-700 dark:text-emerald-300 border-b border-r border-slate-300 dark:border-slate-700">${groupMediaDiaria.toLocaleString('pt-BR')}</td>
        <td class="px-2.5 py-1.5 text-center font-excel text-purple-700 dark:text-purple-300 border-b border-slate-300 dark:border-slate-700">${groupMediaComAtraso.toLocaleString('pt-BR')}</td>
      </tr>
    `;
  });

  const grandCells = datesList.map((_, i) => `<td class="px-2.5 py-2 text-center font-black font-excel border-r border-slate-700">${grandDateSums[i] > 0 ? grandDateSums[i].toLocaleString('pt-BR') : ''}</td>`).join('');
  const grandMediaDiaria = divisorDiasUteis > 0 ? Math.round(grandTotalPrazo / divisorDiasUteis) : 0;
  const grandMediaComAtraso = divisorDiasUteis > 0 ? Math.round(grandTotal / divisorDiasUteis) : grandTotal;

  const matrixWrapperStyle = isRetorno
    ? 'style="height: calc(100vh - 76px); max-height: calc(100vh - 76px);"'
    : '';

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      <div class="desktop-matrix-wrapper" ${matrixWrapperStyle}>
        <table class="desktop-matrix-table">
          <thead>${thead}</thead>
          <tbody>
            ${tbody}
            <tr class="bg-slate-900 text-white text-xs font-black">
              <td colspan="2" class="sticky-col-1 bg-slate-900 px-3 py-2 border-r border-slate-700">TOTAL GERAL</td>
              <td colspan="${fixedColSpan - 2}" class="px-2 py-2 border-r border-slate-700"></td>
              ${grandCells}
              <td class="px-3 py-2 text-center font-excel text-blue-400 border-r border-slate-700">${grandTotal.toLocaleString('pt-BR')}</td>
              <td class="px-2.5 py-2 text-center font-excel text-emerald-400 border-r border-slate-700">${grandMediaDiaria.toLocaleString('pt-BR')}</td>
              <td class="px-2.5 py-2 text-center font-excel text-purple-400">${grandMediaComAtraso.toLocaleString('pt-BR')}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  initResizableColumns();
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

  const tabNames = {
    apoio: 'Apoio Almox',
    corte: 'Visão Corte',
    serigrafia: 'Serigrafia',
    retorno: 'Retorno',
    planoCorte: 'Plano de Corte',
    entregaMes: 'Entrega do Mês',
    programacao: 'Visão Heijunka'
  };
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

/**
 * CAIXA SELETORA MULTI-SELEÇÃO (LINHA DE APOIO / MODELO) AO LADO DA PESQUISA
 */
function toggleApoioModeloDropdown(event) {
  if (event) event.stopPropagation();
  const dd = document.getElementById('apoioModeloDropdown');
  if (!dd) return;
  const isHidden = dd.classList.contains('hidden');
  if (isHidden) {
    dd.classList.remove('hidden');
    renderApoioModeloDropdownList();
    setTimeout(() => document.getElementById('dropdownSearchInput')?.focus(), 30);
  } else {
    dd.classList.add('hidden');
  }
}

document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('apoioModeloSelectorWrapper');
  const dd = document.getElementById('apoioModeloDropdown');
  if (wrapper && dd && !wrapper.contains(e.target)) {
    dd.classList.add('hidden');
  }
});

function getAvailableApoioAndModeloOptions() {
  const apoiosSet = new Set();
  const modelosSet = new Set();

  rawApiRecords.forEach(item => {
    const ap = getLinhaApoioAlmox(item);
    const mod = String(item.MODELO || item.NOME_PRODUTO || '').trim();
    if (ap && ap !== '---') apoiosSet.add(ap.toUpperCase());
    if (mod && mod !== '---') modelosSet.add(mod.toUpperCase());
  });

  const sortedApoios = Array.from(apoiosSet).sort(compareApoioKeys).map(v => ({
    key: `APOIO::${v}`,
    type: 'APOIO',
    label: `APOIO ${v}`,
    raw: v
  }));

  const sortedModelos = Array.from(modelosSet).sort().map(v => ({
    key: `MODELO::${v}`,
    type: 'MODELO',
    label: v,
    raw: v
  }));

  return [...sortedApoios, ...sortedModelos];
}

function renderApoioModeloDropdownList() {
  const listEl = document.getElementById('apoioModeloOptionsList');
  const countEl = document.getElementById('dropdownVisibleCount');
  if (!listEl) return;

  const term = (document.getElementById('dropdownSearchInput')?.value || '').trim().toLowerCase();
  const allOptions = getAvailableApoioAndModeloOptions();
  const filtered = term
    ? allOptions.filter(opt => opt.label.toLowerCase().includes(term) || opt.raw.toLowerCase().includes(term))
    : allOptions;

  if (countEl) countEl.textContent = `${filtered.length} opções`;

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="py-4 text-center text-xs text-slate-400">Nenhuma linha ou modelo encontrado.</div>`;
    return;
  }

  listEl.innerHTML = filtered.slice(0, 120).map(opt => {
    const checked = selectedApoioModeloFilter.has(opt.key);
    const badge = opt.type === 'APOIO'
      ? `<span class="px-1.5 py-0.5 rounded bg-slate-900 text-white dark:bg-slate-800 text-[9px] font-black">APOIO</span>`
      : `<span class="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[9px] font-extrabold">MODELO</span>`;

    return `
      <label class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs select-none">
        <div class="flex items-center space-x-2 min-w-0">
          <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleApoioModeloOption('${opt.key.replace(/'/g, "\\'")}')"
            class="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer flex-shrink-0">
          <span class="truncate font-semibold text-slate-800 dark:text-slate-200">${opt.raw}</span>
        </div>
        ${badge}
      </label>
    `;
  }).join('');
}

function toggleApoioModeloOption(key) {
  if (selectedApoioModeloFilter.has(key)) {
    selectedApoioModeloFilter.delete(key);
  } else {
    selectedApoioModeloFilter.add(key);
  }
  updateApoioModeloSelectorBadge();
  rebuildAllData();
  renderCurrentTab();
}

function selectAllVisibleApoioModelo() {
  const term = (document.getElementById('dropdownSearchInput')?.value || '').trim().toLowerCase();
  const allOptions = getAvailableApoioAndModeloOptions();
  const filtered = term
    ? allOptions.filter(opt => opt.label.toLowerCase().includes(term) || opt.raw.toLowerCase().includes(term))
    : allOptions;

  filtered.forEach(opt => selectedApoioModeloFilter.add(opt.key));
  updateApoioModeloSelectorBadge();
  renderApoioModeloDropdownList();
  rebuildAllData();
  renderCurrentTab();
}

function clearApoioModeloFilter() {
  selectedApoioModeloFilter.clear();
  const input = document.getElementById('dropdownSearchInput');
  if (input) input.value = '';
  updateApoioModeloSelectorBadge();
  renderApoioModeloDropdownList();
  rebuildAllData();
  renderCurrentTab();
}

function updateApoioModeloSelectorBadge() {
  const badge = document.getElementById('apoioModeloSelectorBadge');
  const label = document.getElementById('apoioModeloSelectorLabel');
  const count = selectedApoioModeloFilter.size;

  if (badge && label) {
    if (count > 0) {
      badge.textContent = count;
      badge.classList.remove('hidden');
      label.textContent = count === 1
        ? Array.from(selectedApoioModeloFilter)[0].split('::')[1]
        : 'Selecionados';
    } else {
      badge.classList.add('hidden');
      label.textContent = 'Selecionar Apoio / Modelo';
    }
  }
}

/**
 * CAIXA SELETORA MULTI-SELEÇÃO DE STATUS ABASTECIDO (PLANO DE CORTE)
 */
function togglePlanoCorteAbastecidoDropdown(event) {
  if (event) event.stopPropagation();
  const dd = document.getElementById('planoCorteAbastecidoDropdown');
  if (!dd) return;
  const isHidden = dd.classList.contains('hidden');
  if (isHidden) {
    dd.classList.remove('hidden');
    renderPlanoCorteAbastecidoDropdownList();
  } else {
    dd.classList.add('hidden');
  }
}

function getAvailablePlanoCorteAbastecidoOptions() {
  const countsMap = new Map();
  for (let i = 0, len = rawApiRecords.length; i < len; i++) {
    const item = rawApiRecords[i];
    const st = item._idx?.abastecido || String(
      item['STATUS_DA_OPERAÇÃO_042'] ||
      item.STATUS_DA_OPERACAO_042 ||
      item.ABASTECIDO ||
      item.STATUS_SERIG_E_CORTE ||
      item.STATUS_CORTE ||
      '---'
    ).trim().toUpperCase();

    if (!st || st === 'APOIO FINALIZADO' || st.includes('APOIO FINALIZADO')) continue;
    const qtdProgramada = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO'] || item.QTD_A_CORTAR);
    const saldoCort = getSaldoCorte(item);
    if (qtdProgramada <= 0 && saldoCort <= 0) continue;

    countsMap.set(st, (countsMap.get(st) || 0) + 1);
  }

  return Array.from(countsMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
    .map(([status, count]) => ({ status, count }));
}

function renderPlanoCorteAbastecidoDropdownList() {
  const listEl = document.getElementById('planoCorteAbastecidoOptionsList');
  if (!listEl) return;

  const options = getAvailablePlanoCorteAbastecidoOptions();
  if (options.length === 0) {
    listEl.innerHTML = `<div class="py-4 text-center text-xs text-slate-400">Nenhum status encontrado.</div>`;
    return;
  }

  listEl.innerHTML = options.map(opt => {
    const checked = selectedPlanoCorteAbastecidoFilter.has(opt.status);
    return `
      <label class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs select-none transition">
        <div class="flex items-center space-x-2 min-w-0">
          <input type="checkbox" ${checked ? 'checked' : ''} onchange="togglePlanoCorteAbastecidoOption('${opt.status.replace(/'/g, "\'")}')"
            class="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer flex-shrink-0">
          <span class="truncate font-bold text-slate-800 dark:text-slate-200">${opt.status}</span>
        </div>
        <span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-excel font-bold text-slate-500 dark:text-slate-400 flex-shrink-0">
          ${opt.count} OPs
        </span>
      </label>
    `;
  }).join('');
}

function togglePlanoCorteAbastecidoOption(statusVal) {
  if (selectedPlanoCorteAbastecidoFilter.has(statusVal)) {
    selectedPlanoCorteAbastecidoFilter.delete(statusVal);
  } else {
    selectedPlanoCorteAbastecidoFilter.add(statusVal);
  }
  updatePlanoCorteAbastecidoSelectorBadge();
  rebuildTabData('planoCorte');
  renderCurrentTab();
}

function clearPlanoCorteAbastecidoFilter() {
  selectedPlanoCorteAbastecidoFilter.clear();
  updatePlanoCorteAbastecidoSelectorBadge();
  renderPlanoCorteAbastecidoDropdownList();
  rebuildTabData('planoCorte');
  renderCurrentTab();
}

function updatePlanoCorteAbastecidoSelectorBadge() {
  const badge = document.getElementById('planoCorteAbastecidoSelectorBadge');
  const label = document.getElementById('planoCorteAbastecidoSelectorLabel');
  const count = selectedPlanoCorteAbastecidoFilter.size;

  if (badge && label) {
    if (count > 0) {
      badge.textContent = count;
      badge.classList.remove('hidden');
      label.textContent = count === 1
        ? Array.from(selectedPlanoCorteAbastecidoFilter)[0]
        : `${count} Status`;
    } else {
      badge.classList.add('hidden');
      label.textContent = 'Status Abastecido';
    }
  }
}

/**
 * RENDERIZAÇÃO DA ABA "PLANO DE CORTE" (ESTILO MATRIZ CONSOLIDADA + 27 COLUNAS)
 */
function formatEmbarqueCurto(dateStr) {
  if (!dateStr || dateStr === '---') return '---';
  const parts = dateStr.split('/');
  if (parts.length >= 2) {
    const meses = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
    const dia = parts[0].padStart(2, '0');
    const mesIdx = parseInt(parts[1], 10) - 1;
    if (mesIdx >= 0 && mesIdx < 12) {
      return `${dia}-${meses[mesIdx]}`;
    }
  }
  return dateStr;
}

function getLoteTalaoBadgeHtml(lote) {
  const code = String(lote || '---').trim().toUpperCase();
  if (!code || code === '---') return `<span class="text-slate-400">---</span>`;

  let badgeClass = "bg-amber-400 text-slate-950 border border-amber-500";
  if (code.startsWith('UEXP')) {
    badgeClass = "bg-cyan-400 text-slate-950 border border-cyan-500";
  } else if (code.startsWith('FIL')) {
    badgeClass = "bg-orange-400 text-slate-950 border border-orange-500";
  }

  return `<span class="inline-block px-2 py-0.5 rounded font-mono font-black text-[11px] tracking-tight ${badgeClass}">${code}</span>`;
}

function getAbastecidoBadgeHtml(status) {
  const st = String(status || '---').trim().toUpperCase();
  if (st.includes('DENTRO DO APOIO') || st.includes('CONCLU') || st === 'OK') {
    return `<span class="inline-block px-2.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-extrabold text-[10px] tracking-tight whitespace-nowrap">${st}</span>`;
  }
  if (st.includes('GIRO')) {
    return `<span class="inline-block px-2.5 py-0.5 rounded bg-purple-600 text-white font-extrabold text-[10px] tracking-tight whitespace-nowrap">${st}</span>`;
  }
  if (st.includes('FALTA')) {
    return `<span class="inline-block px-2.5 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/90 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-extrabold text-[10px] tracking-tight whitespace-nowrap">${st}</span>`;
  }
  return `<span class="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-bold text-[10px] whitespace-nowrap">${st}</span>`;
}

function getOrdemBadgeHtml(ordem, abastecido) {
  const st = String(abastecido || '').toUpperCase();
  const isDestaque = st.includes('GIRO') || st.includes('SERIG');
  const cls = isDestaque
    ? "bg-purple-600 text-white font-black"
    : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100 font-bold";
  return `<span class="inline-block px-2 py-0.5 rounded font-mono text-[11px] ${cls}">${ordem}</span>`;
}

function renderSolaCellBadge(solaVal) {
  const s = String(solaVal || '').trim().toUpperCase();
  if (!s || s === '---' || s === '#N/A') return `<span class="text-slate-400">---</span>`;
  if (s === 'OK') return `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 font-extrabold text-[10px]">OK</span>`;
  if (s === 'FLC') return `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 font-extrabold text-[10px]">FLC</span>`;
  return `<span class="font-bold text-[10px] uppercase">${s}</span>`;
}

function getFollowCellProps(val) {
  const raw = String(val || '').trim();
  const clean = raw.replace(/^[-–—\s]+$/, '');
  if (!clean || clean === '---') {
    return {
      tdClass: 'bg-white dark:bg-slate-900 text-slate-300 dark:text-slate-700',
      text: '-',
      title: ''
    };
  }

  const up = clean.toUpperCase();
  const escapedTitle = clean.replace(/"/g, '&quot;');

  if (up === 'MP OK' || up === 'OK') {
    return {
      tdClass: 'bg-emerald-600 text-white font-black',
      text: clean,
      title: escapedTitle
    };
  }

  const hasOC = /\bOC\b/.test(up) || up.includes(' OC ');
  const hasFaltaFatura = up.includes('FALTA FATURA');
  const hasNF = /\bNF\b/.test(up) || up.includes(' NF ') || up.includes('NF-');

  if (hasOC || hasFaltaFatura) {
    return {
      tdClass: 'bg-red-600 text-white font-bold',
      text: clean,
      title: escapedTitle
    };
  }

  if (hasNF) {
    return {
      tdClass: 'bg-amber-400 text-slate-950 font-bold',
      text: clean,
      title: escapedTitle
    };
  }

  return {
    tdClass: 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold',
    text: clean,
    title: escapedTitle
  };
}

function getFollowSquareProps(val) {
  const raw = String(val || '').trim();
  const clean = raw.replace(/^[-–—\s]+$/, '');

  if (!clean || clean === '---') {
    return {
      squareClass: 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700',
      label: '',
      title: 'Sem pendência / Vazio'
    };
  }

  const up = clean.toUpperCase();
  const escapedTitle = clean.replace(/"/g, '&quot;');

  if (up === 'MP OK' || up === 'OK') {
    return {
      squareClass: 'bg-emerald-600 border border-emerald-700 shadow-2xs',
      label: 'OK',
      title: escapedTitle
    };
  }

  const hasOC = /\bOC\b/.test(up) || up.includes(' OC ');
  const hasFaltaFatura = up.includes('FALTA FATURA');
  const hasNF = /\bNF\b/.test(up) || up.includes(' NF ') || up.includes('NF-');

  if (hasOC || hasFaltaFatura) {
    return {
      squareClass: 'bg-red-600 border border-red-700 shadow-2xs',
      label: '',
      title: escapedTitle
    };
  }

  if (hasNF) {
    return {
      squareClass: 'bg-amber-400 border border-amber-500 shadow-2xs',
      label: '',
      title: escapedTitle
    };
  }

  return {
    squareClass: 'bg-white dark:bg-slate-800 border border-slate-400 dark:border-slate-600',
    label: '',
    title: escapedTitle
  };
}

function renderFollowSquareHtml(val) {
  const p = getFollowSquareProps(val);
  return `<span title="${p.title}" class="inline-flex items-center justify-center w-5 h-5 rounded-[4px] ${p.squareClass} text-[8.5px] font-black text-white align-middle">${p.label}</span>`;
}

function renderPlanoCorteMatrix(container) {
  document.getElementById('sectionFeedTitle').textContent = `Plano de Corte (${dataPlanoCorte.length} OPs)`;
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  if (dataPlanoCorte.length === 0) {
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">Nenhum registro encontrado no Plano de Corte para o filtro selecionado.</div>`;
    return;
  }

  const groupsMap = new Map();
  dataPlanoCorte.forEach(r => {
    if (!groupsMap.has(r.apoio)) groupsMap.set(r.apoio, []);
    groupsMap.get(r.apoio).push(r);
  });
  const sortedKeys = Array.from(groupsMap.keys()).sort(compareApoioKeys);

  const thead = `
    <tr class="bg-slate-900 text-white text-[10px] uppercase tracking-wider">
      <th class="sticky-col-1 bg-slate-900 px-3 py-2.5 text-left border-b border-r border-slate-700" style="width: 76px; min-width: 76px;">Apoio</th>
      <th class="sticky-col-2 bg-slate-900 px-3 py-2.5 text-left border-b border-r border-slate-700" style="width: 170px; min-width: 170px;">Modelo</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 58px;">P.Apoio</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 48px;">Freq</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 56px;">Sup.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 62px;">Giro Ap.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 58px;">Serig.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 62px;">Giro Ser.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 66px;">Costura</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 58px;">K.Cost</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 46px;">Máq.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 62px;">Mont.</th>
      <th class="px-2 py-2.5 text-center border-b border-r border-slate-700" style="width: 60px;">Solado</th>
      <th class="px-2.5 py-2.5 text-left border-b border-r border-slate-700" style="width: 90px;">Família</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 98px;">Sem. Orig.</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 90px;">Dt_Embarque</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 78px;">Sem. Prod.</th>
      <th class="px-3 py-2.5 text-left border-b border-r border-slate-700 whitespace-nowrap" style="width: 240px;">Nome Produto</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 125px;">Lote (Talão)</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 105px;">Ordem</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 bg-blue-950 text-blue-300 whitespace-nowrap" style="width: 105px;">Qtd_Prog.</th>
      <th class="px-3 py-2.5 text-left border-b border-r border-slate-700 whitespace-nowrap" style="width: 145px;">Abastecido</th>
      <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 105px;" title="DATA_ORIGINAL">Entrada / Apoio</th>
      <th class="px-1.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 64px;" title="Follow M2">F. M2</th>
      <th class="px-1.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 64px;" title="Follow Par">F. Par</th>
      <th class="px-1.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 64px;" title="Follow Und">F. Und</th>
      <th class="px-1.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap" style="width: 68px;" title="Follow Tecelagem">F. Tec.</th>
      <th class="px-2 py-2.5 text-center border-b border-slate-700 whitespace-nowrap" style="width: 62px;">Solado</th>
    </tr>
  `;

  let tbody = "";
  let grandTotalQtd = 0;

  sortedKeys.forEach(apoioKey => {
    const rows = groupsMap.get(apoioKey);
    let groupTotalQtd = 0;

    rows.forEach(r => {
      groupTotalQtd += r.qtdProgramada;
      grandTotalQtd += r.qtdProgramada;

      const isFluor = r.nomeProduto.includes('FLUOR');
      const prodHighlight = isFluor
        ? "text-rose-600 dark:text-rose-400 font-extrabold"
        : "text-slate-900 dark:text-white font-semibold";

      tbody += `
        <tr onclick="openPlanoCorteOpSidebar(${r.rawIndex})" title="Clique para ver detalhes e descrição do Follow da OP ${r.ordem}"
          class="bg-white dark:bg-slate-900 hover:bg-blue-50/70 dark:hover:bg-slate-800/80 transition text-xs cursor-pointer">
          <td class="sticky-col-1 bg-white dark:bg-slate-900 px-3 py-1.5 font-black text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.apoio}</td>
          <td class="sticky-col-2 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-slate-900 dark:text-white border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.modelo}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.pessApoio || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.freq || '0'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-amber-700 dark:text-amber-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.supermercado > 0 ? r.supermercado.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-indigo-700 dark:text-indigo-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.giroApoio > 0 ? r.giroApoio.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.serigrafia || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-purple-600 dark:text-purple-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.serigGiro > 0 ? r.serigGiro.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.costura || '---'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-emerald-600 dark:text-emerald-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800">${r.kanbanCost > 0 ? r.kanbanCost.toLocaleString('pt-BR') : '-'}</td>
          <td class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800">${r.maqProg || '1'}</td>
          <td class="px-2 py-1.5 text-center font-excel text-cyan-600 dark:text-cyan-400 font-semibold border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.montagem || '---'}</td>
          <td class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${renderSolaCellBadge(r.sola)}</td>
          <td class="px-2.5 py-1.5 text-left text-slate-600 dark:text-slate-400 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.familia || ''}</td>
          <td class="px-2 py-1.5 text-center font-excel text-slate-600 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.semanaOriginal}</td>
          <td class="px-2 py-1.5 text-center font-excel font-bold text-blue-600 dark:text-blue-400 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${formatEmbarqueCurto(r.dtEmbarque)}</td>
          <td class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
            <span class="inline-block min-w-[28px] px-1.5 py-0.5 rounded bg-rose-600 text-white font-black font-excel text-[11px]">${r.semanaProducao}</span>
          </td>
          <td class="px-3 py-1.5 ${prodHighlight} border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.nomeProduto}</td>
          <td class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${getLoteTalaoBadgeHtml(r.lote)}</td>
          <td class="px-2 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${getOrdemBadgeHtml(r.ordem, r.abastecido)}</td>
          <td class="px-2.5 py-1.5 text-center font-black font-excel text-slate-900 dark:text-white border-b border-r border-slate-200 dark:border-slate-800 bg-blue-50/30 dark:bg-blue-950/15 whitespace-nowrap">${r.qtdProgramada.toLocaleString('pt-BR')}</td>
          <td class="px-3 py-1.5 text-left border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${getAbastecidoBadgeHtml(r.abastecido)}</td>
          <td class="px-2.5 py-1.5 text-center font-excel font-bold text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.dataOriginal || '---'}</td>
          <td class="px-1.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${renderFollowSquareHtml(r.followM2)}</td>
          <td class="px-1.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${renderFollowSquareHtml(r.followPar)}</td>
          <td class="px-1.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${renderFollowSquareHtml(r.followUnd)}</td>
          <td class="px-1.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800">${renderFollowSquareHtml(r.followTecelagem)}</td>
          <td class="px-2 py-1.5 text-center border-b border-slate-200 dark:border-slate-800 whitespace-nowrap">${renderSolaCellBadge(r.sola)}</td>
        </tr>
      `;
    });

    tbody += `
      <tr class="bg-slate-200/80 dark:bg-slate-800/90 text-slate-900 dark:text-white text-xs font-extrabold">
        <td colspan="2" class="sticky-col-1 bg-slate-200 dark:bg-slate-800 px-3 py-1.5 border-b border-r border-slate-300 dark:border-slate-700">Subtotal ${apoioKey} (${rows.length} OPs)</td>
        <td colspan="18" class="px-2 py-1.5 border-b border-r border-slate-300 dark:border-slate-700"></td>
        <td class="px-2.5 py-1.5 text-center font-excel text-blue-700 dark:text-blue-300 border-b border-r border-slate-300 dark:border-slate-700">${groupTotalQtd.toLocaleString('pt-BR')}</td>
        <td colspan="7" class="px-3 py-1.5 border-b border-slate-300 dark:border-slate-700"></td>
      </tr>
    `;
  });

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      <div class="desktop-matrix-wrapper" style="height: calc(100vh - 76px); max-height: calc(100vh - 76px);">
        <table class="desktop-matrix-table">
          <thead>${thead}</thead>
          <tbody>
            ${tbody}
            <tr class="bg-slate-900 text-white text-xs font-black">
              <td colspan="2" class="sticky-col-1 bg-slate-900 px-3 py-2 border-r border-slate-700">TOTAL GERAL (${dataPlanoCorte.length} OPs)</td>
              <td colspan="18" class="px-2 py-2 border-r border-slate-700"></td>
              <td class="px-2.5 py-2 text-center font-excel text-blue-400 border-r border-slate-700">${grandTotalQtd.toLocaleString('pt-BR')}</td>
              <td colspan="7" class="px-3 py-2"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  initResizableColumns();
}

function renderTabPlanoCorteCards() {
  document.getElementById('sectionFeedTitle').textContent = `Plano de Corte (${dataPlanoCorte.length} OPs)`;
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  const container = document.getElementById('cardsFeedContainer');
  container.className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-16";

  if (dataPlanoCorte.length === 0) {
    container.className = "pb-16";
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">Nenhum registro encontrado.</div>`;
    return;
  }

  container.innerHTML = dataPlanoCorte.map(r => `
    <div onclick="openPlanoCorteOpSidebar(${r.rawIndex})"
      class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 relative overflow-hidden shadow-xs flex flex-col justify-between cursor-pointer active:scale-[0.99] transition">
      <div class="absolute top-0 left-0 right-0 h-1 bg-indigo-600"></div>

      <div>
        <div class="flex items-start justify-between gap-2 mb-2.5 pt-0.5">
          <div class="space-y-1">
            <div class="flex items-center flex-wrap gap-1.5">
              <span class="px-2.5 py-0.5 rounded-md text-[10.5px] font-black bg-slate-900 text-white dark:bg-slate-800">APOIO ${r.apoio}</span>
              <span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black font-excel">SEM ${r.semanaProducao}</span>
              <span class="text-[11px] font-bold text-blue-600 dark:text-blue-400 font-excel">${formatEmbarqueCurto(r.dtEmbarque)}</span>
            </div>
            <h2 class="text-sm font-black text-slate-900 dark:text-white leading-snug pt-0.5">${r.nomeProduto}</h2>
          </div>
          <div class="text-right flex-shrink-0">
            <span class="text-lg font-black text-blue-600 dark:text-blue-400 font-excel block">${r.qtdProgramada.toLocaleString('pt-BR')}</span>
            <span class="text-[10px] font-bold text-slate-400">prs</span>
          </div>
        </div>

        <div class="flex items-center justify-between flex-wrap gap-2 py-2 border-t border-slate-100 dark:border-slate-800">
          <div class="flex items-center gap-1.5">
            ${getLoteTalaoBadgeHtml(r.lote)}
            ${getOrdemBadgeHtml(r.ordem, r.abastecido)}
          </div>
          ${getAbastecidoBadgeHtml(r.abastecido)}
        </div>
      </div>

      <div class="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80 font-excel">
        <span>Entrada / Apoio: <strong>${r.dataOriginal || '---'}</strong></span>
        <div class="flex items-center space-x-1">
          ${renderFollowSquareHtml(r.followM2)}
          ${renderFollowSquareHtml(r.followPar)}
          ${renderFollowSquareHtml(r.followUnd)}
          ${renderFollowSquareHtml(r.followTecelagem)}
        </div>
      </div>
    </div>
  `).join('');
}

function buildSidebarFollowCardHtml(label, rawVal) {
  const clean = String(rawVal || '').trim().replace(/^[-–—\s]+$/, '');
  if (!clean || clean === '---') {
    return `
      <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <span class="text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400">${label}</span>
        <span class="inline-flex items-center space-x-1.5 text-[11px] text-slate-400">
          <span class="w-3 h-3 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600"></span>
          <span>Sem registro</span>
        </span>
      </div>
    `;
  }

  const up = clean.toUpperCase();
  const hasOC = /\bOC\b/.test(up) || up.includes(' OC ');
  const hasFaltaFatura = up.includes('FALTA FATURA');
  const hasNF = /\bNF\b/.test(up) || up.includes(' NF ') || up.includes('NF-');

  let dotClass = 'bg-white border border-slate-400';
  let boxClass = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200';

  if (up === 'MP OK' || up === 'OK') {
    dotClass = 'bg-emerald-600';
    boxClass = 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200';
  } else if (hasOC || hasFaltaFatura) {
    dotClass = 'bg-red-600';
    boxClass = 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800/70 text-red-900 dark:text-red-200';
  } else if (hasNF) {
    dotClass = 'bg-amber-400';
    boxClass = 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/70 text-amber-950 dark:text-amber-200';
  }

  return `
    <div class="p-2.5 rounded-xl border ${boxClass} space-y-1">
      <div class="flex items-center space-x-1.5">
        <span class="w-3 h-3 rounded-[3px] flex-shrink-0 ${dotClass}"></span>
        <span class="text-[10px] font-extrabold uppercase tracking-wider opacity-80">${label}</span>
      </div>
      <p class="text-[11.5px] font-semibold leading-snug break-words">${clean}</p>
    </div>
  `;
}

function openPlanoCorteOpSidebar(rawIndex) {
  const item = rawApiRecords[rawIndex];
  if (!item) return;

  const apoio = getLinhaApoioAlmox(item) || '---';
  const modelo = String(item.MODELO || item.NOME_PRODUTO || '---').trim();
  const nomeProduto = String(item.NOME_PRODUTO || item.DESCRICAO || modelo).trim();
  const ordem = item.ORDEM || '---';
  const semana = item.SEMANA || '---';
  const lote = item.LOTE || '---';
  const cor = item.COR || 'Não informada';
  const embarque = getStrictCleanDate(item.DATA_EMBARQUE || item.EMBARQUE) || item.DATA_EMBARQUE || '---';
  const qty = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO']);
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

  const followM2 = getFlexibleField(item, ['FOLLOW_M2', 'FOLLOW M2', 'FOLLOWM2']);
  const followPar = getFlexibleField(item, ['FOLLOW_PAR', 'FOLLOW PAR', 'FOLLOWPAR']);
  const followUnd = getFlexibleField(item, ['FOLLOW_UND', 'FOLLOW UND', 'FOLLOWUND']);
  const followTec = getFlexibleField(item, ['FOLLOW_TECELAGEM', 'FOLLOW TECELAGEM', 'FOLLOWTECELAGEM']);

  document.getElementById('sbSubheader').textContent = `Apoio: ${apoio} • Lote: ${lote}`;
  document.getElementById('sbModelo').textContent = modelo;
  document.getElementById('sbTotalQtd').textContent = `${qty.toLocaleString('pt-BR')} prs`;

  document.getElementById('sbOrdersList').innerHTML = `
    <div class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-3.5 space-y-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center flex-wrap gap-1.5">
          <span class="px-2 py-0.5 rounded bg-purple-600 text-white font-mono text-[11px] font-bold">OP: ${ordem}</span>
          <span class="px-2 py-0.5 rounded bg-rose-600 text-white font-excel text-[10px] font-bold">Sem: ${semana}</span>
          ${getLoteTalaoBadgeHtml(lote)}
        </div>
        <span class="font-black text-slate-900 dark:text-white text-xs font-excel">${qty.toLocaleString('pt-BR')} prs</span>
      </div>

      <div class="text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
        <div><span class="text-[10px] uppercase font-bold text-slate-400">Produto:</span> ${nomeProduto}</div>
        <div class="grid grid-cols-2 gap-2 pt-1 text-[11px]">
          <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Cor:</span> ${cor}</div>
          <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Embarque:</span> ${embarque}</div>
        </div>
        <div class="pt-2 flex items-center justify-between border-t border-slate-200 dark:border-slate-800/80">
          <span class="text-[10px] uppercase font-bold text-slate-400">Abastecido:</span>
          ${getAbastecidoBadgeHtml(abastecido)}
        </div>
        <div class="flex items-center justify-between text-[11px]">
          <span class="text-[10px] uppercase font-bold text-slate-400">Entrada / Apoio:</span>
          <span class="font-excel font-bold text-slate-800 dark:text-slate-200">${extractItemDate(item, 'planoCorte') || getStrictCleanDate(item.DATA_ORIGINAL) || '---'}</span>
        </div>
      </div>

      <div class="pt-2.5 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
        <span class="text-[10px] uppercase font-black tracking-wider text-slate-500 dark:text-slate-400 block">
          Status de Follow / Materiais
        </span>
        ${buildSidebarFollowCardHtml('Follow M2', followM2)}
        ${buildSidebarFollowCardHtml('Follow Par', followPar)}
        ${buildSidebarFollowCardHtml('Follow Und', followUnd)}
        ${buildSidebarFollowCardHtml('Follow Tecelagem', followTec)}
      </div>
    </div>
  `;

  const sidebar = document.getElementById('detailSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  backdrop.classList.remove('hidden');
  setTimeout(() => {
    sidebar.classList.remove('translate-y-full', 'lg:translate-x-full');
  }, 10);
}

/**
 * RENDERIZAÇÃO DA ABA "ENTREGA DO MÊS" (AGRUPADA POR MÊS COM RESUMO E GRÁFICO PIZZA)
 */
/**
 * GERADOR DE GRÁFICO PIZZA 3D EXECUTIVO (BASE EXTRUDADA + ILUMINAÇÃO + RÓTULOS)
 */
function build3DPieChartSvg(items, total, chartId) {
  if (!total || total <= 0) {
    return `<div class="h-44 flex items-center justify-center text-xs text-slate-400">Sem dados</div>`;
  }

  const validItems = items.filter(it => it.value > 0);
  const cx = 150;
  const cy = 92;
  const rx = 86;
  const ry = 54;
  const depth = 18;

  let defs = `<defs>
    <filter id="shadow_${chartId}" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#0f172a" flood-opacity="0.22"/>
    </filter>
  `;

  validItems.forEach((it, idx) => {
    defs += `
      <linearGradient id="gradTop_${chartId}_${idx}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${it.lightColor || it.color}" />
        <stop offset="100%" stop-color="${it.color}" />
      </linearGradient>
      <linearGradient id="gradSide_${chartId}_${idx}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${it.color}" />
        <stop offset="100%" stop-color="${it.darkColor || it.color}" />
      </linearGradient>
    `;
  });
  defs += `</defs>`;

  let acc = 0;
  const slices = validItems.map((it, idx) => {
    const pct = it.value / total;
    const startAngle = acc * 2 * Math.PI - Math.PI / 2;
    acc += pct;
    const endAngle = acc * 2 * Math.PI - Math.PI / 2;
    const midAngle = (startAngle + endAngle) / 2;
    return { ...it, idx, pct, startAngle, endAngle, midAngle };
  });

  // 1. Extrusão 3D (paredes laterais inferiores)
  let sideWalls = '';
  slices.forEach(s => {
    if (s.pct >= 0.999) {
      sideWalls += `
        <path d="M ${cx - rx} ${cy} L ${cx - rx} ${cy + depth} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy + depth} L ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z"
          fill="url(#gradSide_${chartId}_${s.idx})" />
      `;
      return;
    }

    const x1 = cx + rx * Math.cos(s.startAngle);
    const y1 = cy + ry * Math.sin(s.startAngle);
    const x2 = cx + rx * Math.cos(s.endAngle);
    const y2 = cy + ry * Math.sin(s.endAngle);
    const largeArc = s.pct > 0.5 ? 1 : 0;

    sideWalls += `
      <path d="M ${x1.toFixed(2)} ${y1.toFixed(2)}
               L ${x1.toFixed(2)} ${(y1 + depth).toFixed(2)}
               A ${rx} ${ry} 0 ${largeArc} 1 ${x2.toFixed(2)} ${(y2 + depth).toFixed(2)}
               L ${x2.toFixed(2)} ${y2.toFixed(2)}
               A ${rx} ${ry} 0 ${largeArc} 0 ${x1.toFixed(2)} ${y1.toFixed(2)} Z"
        fill="url(#gradSide_${chartId}_${s.idx})" stroke="rgba(15,23,42,0.18)" stroke-width="0.6" />
    `;
  });

  // 2. Tampo superior iluminado + Rótulos de porcentagem
  let topFaces = '';
  let labelsLayer = '';

  slices.forEach(s => {
    const pctText = `${Math.round(s.pct * 100)}%`;

    if (s.pct >= 0.999) {
      topFaces += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gradTop_${chartId}_${s.idx})" stroke="#ffffff" stroke-width="1.2" />`;
      labelsLayer += `
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="900" font-family="Inter, sans-serif">
          ${pctText}
        </text>
      `;
      return;
    }

    const x1 = cx + rx * Math.cos(s.startAngle);
    const y1 = cy + ry * Math.sin(s.startAngle);
    const x2 = cx + rx * Math.cos(s.endAngle);
    const y2 = cy + ry * Math.sin(s.endAngle);
    const largeArc = s.pct > 0.5 ? 1 : 0;

    topFaces += `
      <path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rx} ${ry} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z"
        fill="url(#gradTop_${chartId}_${s.idx})" stroke="#ffffff" stroke-width="1.2" />
    `;

    if (s.pct >= 0.06) {
      const lx = cx + (rx * 0.62) * Math.cos(s.midAngle);
      const ly = cy + (ry * 0.62) * Math.sin(s.midAngle);
      labelsLayer += `
        <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" fill="#ffffff"
          font-size="10.5" font-weight="900" font-family="Inter, sans-serif"
          style="text-shadow: 0 1px 2px rgba(0,0,0,0.65);">
          ${pctText}
        </text>
      `;
    }
  });

  // 3. Reflexo especular sutil no topo para efeito 3D vítreo
  const gloss = `<ellipse cx="${cx}" cy="${cy - 6}" rx="${rx * 0.72}" ry="${ry * 0.55}" fill="rgba(255,255,255,0.10)" pointer-events="none" />`;

  return `
    <svg viewBox="0 0 300 205" class="w-full max-w-[270px] h-44 mx-auto select-none">
      ${defs}
      <g filter="url(#shadow_${chartId})">
        ${sideWalls}
        ${topFaces}
        ${gloss}
      </g>
      ${labelsLayer}
    </svg>
  `;
}

/**
 * RENDERIZAÇÃO DA ABA "ENTREGA DO MÊS" (STATUS + MARCAS + GRÁFICOS 3D + TABELA)
 */
function renderTabEntregaMes() {
  const container = document.getElementById('cardsFeedContainer');
  container.className = "space-y-6 pb-8";
  document.getElementById('sectionFeedTitle').textContent = `Entrega do Mês (${dataEntregaMes.length} OPs)`;
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  if (dataEntregaMes.length === 0) {
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">Nenhum registro encontrado para o período ou filtro selecionado.</div>`;
    return;
  }

  const monthsMap = new Map();
  dataEntregaMes.forEach(r => {
    if (!monthsMap.has(r.monthSortKey)) {
      monthsMap.set(r.monthSortKey, { title: r.monthTitle, rows: [] });
    }
    monthsMap.get(r.monthSortKey).rows.push(r);
  });

  const sortedMonthKeys = Array.from(monthsMap.keys()).sort();

  const statusConfig = [
    { key: 'FALTA CORTAR', label: 'FALTA CORTAR', color: '#dc2626', lightColor: '#f87171', darkColor: '#7f1d1d', textClass: 'text-red-600 dark:text-red-400 font-black' },
    { key: 'GIRO DE CORTE', label: 'GIRO DE CORTE', color: '#ea580c', lightColor: '#fb923c', darkColor: '#7c2d12', textClass: 'text-slate-900 dark:text-white font-bold' },
    { key: 'ENF. OK FALTA SERIG.', label: 'ENF. OK FALTA SERIG.', color: '#64748b', lightColor: '#94a3b8', darkColor: '#334155', textClass: 'text-slate-900 dark:text-white font-bold' },
    { key: 'GIRO SERIGRAFIA', label: 'GIRO SERIGRAFIA', color: '#16a34a', lightColor: '#4ade80', darkColor: '#14532d', textClass: 'text-slate-900 dark:text-white font-bold' },
    { key: 'GIRO DO APOIO', label: 'GIRO DO APOIO', color: '#7c3aed', lightColor: '#a78bfa', darkColor: '#4c1d95', textClass: 'text-purple-600 dark:text-purple-400 font-bold' },
    { key: 'KANBAN SUPERMERCADO', label: 'KANBAN SUPERMERCADO', color: '#2563eb', lightColor: '#60a5fa', darkColor: '#1e3a8a', textClass: 'text-blue-600 dark:text-blue-400 font-bold' }
  ];

  const brandPalette = {
    'FILA': { color: '#1d4ed8', lightColor: '#60a5fa', darkColor: '#1e3a8a', badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' },
    'UMBRO': { color: '#059669', lightColor: '#34d399', darkColor: '#064e3b', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
    'ASICS': { color: '#d97706', lightColor: '#fbbf24', darkColor: '#78350f', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
    'OUTRAS': { color: '#64748b', lightColor: '#94a3b8', darkColor: '#334155', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' }
  };

  const htmlBlocks = sortedMonthKeys.map((mKey, mIdx) => {
    const group = monthsMap.get(mKey);
    const rows = [...group.rows].sort((a, b) => {
      if (a.dateNum !== b.dateNum) return a.dateNum - b.dateNum;
      return String(a.ordem).localeCompare(String(b.ordem), undefined, { numeric: true });
    });

    const sums = {
      'FALTA CORTAR': 0,
      'GIRO DE CORTE': 0,
      'ENF. OK FALTA SERIG.': 0,
      'GIRO SERIGRAFIA': 0,
      'GIRO DO APOIO': 0,
      'KANBAN SUPERMERCADO': 0
    };
    const brandMap = new Map();
    let monthTotal = 0;

    rows.forEach(r => {
      monthTotal += r.qtd;

      // Soma Status
      const st = r.abastecido;
      if (st.includes('FALTA CORTAR')) sums['FALTA CORTAR'] += r.qtd;
      else if (st.includes('GIRO DE CORTE')) sums['GIRO DE CORTE'] += r.qtd;
      else if (st.includes('ENF') && st.includes('SERIG')) sums['ENF. OK FALTA SERIG.'] += r.qtd;
      else if (st.includes('GIRO SERIG')) sums['GIRO SERIGRAFIA'] += r.qtd;
      else if (st.includes('GIRO DO APOIO') || st.includes('GIRO APOIO')) sums['GIRO DO APOIO'] += r.qtd;
      else if (st.includes('SUPERMERCADO') || st.includes('KANBAN')) sums['KANBAN SUPERMERCADO'] += r.qtd;
      else sums['GIRO DE CORTE'] += r.qtd;

      // Soma Marca
      const bName = r.marca || 'OUTRAS';
      brandMap.set(bName, (brandMap.get(bName) || 0) + r.qtd);
    });

    // Itens para Gráfico 3D de Status
    const statusChartItems = statusConfig.map(sc => ({
      label: sc.label,
      value: sums[sc.key] || 0,
      color: sc.color,
      lightColor: sc.lightColor,
      darkColor: sc.darkColor
    }));

    const statusRowsHtml = statusConfig.map(sc => {
      const val = sums[sc.key] || 0;
      const pct = monthTotal > 0 ? Math.round((val / monthTotal) * 100) : 0;
      return `
        <tr class="border-b border-slate-200 dark:border-slate-800 text-xs">
          <td class="px-3 py-1.5 flex items-center space-x-2 ${sc.textClass}">
            <span class="w-2.5 h-2.5 rounded-xs flex-shrink-0" style="background:${sc.color}"></span>
            <span>${sc.label}</span>
          </td>
          <td class="px-3 py-1.5 text-right font-excel ${sc.textClass}">${val.toLocaleString('pt-BR')}</td>
          <td class="px-2.5 py-1.5 text-right font-excel text-[11px] font-bold text-slate-500 dark:text-slate-400">${pct}%</td>
        </tr>
      `;
    }).join('');

    // Itens para Gráfico 3D de Marcas
    const sortedBrands = Array.from(brandMap.entries()).sort((a, b) => b[1] - a[1]);
    const brandChartItems = sortedBrands.map(([bName, val]) => {
      const pal = brandPalette[bName] || brandPalette['OUTRAS'];
      return {
        label: bName,
        value: val,
        color: pal.color,
        lightColor: pal.lightColor,
        darkColor: pal.darkColor
      };
    });

    const brandRowsHtml = sortedBrands.map(([bName, val]) => {
      const pal = brandPalette[bName] || brandPalette['OUTRAS'];
      const pct = monthTotal > 0 ? Math.round((val / monthTotal) * 100) : 0;
      return `
        <tr class="border-b border-slate-200 dark:border-slate-800 text-xs">
          <td class="px-3 py-2 flex items-center space-x-2 font-black text-slate-900 dark:text-white">
            <span class="w-2.5 h-2.5 rounded-xs flex-shrink-0" style="background:${pal.color}"></span>
            <span>${bName}</span>
          </td>
          <td class="px-3 py-2 text-right font-excel font-black text-slate-900 dark:text-white">${val.toLocaleString('pt-BR')} <span class="text-[10px] font-normal text-slate-400">prs</span></td>
          <td class="px-3 py-2 text-right">
            <span class="px-2 py-0.5 rounded-full text-[10.5px] font-black font-excel ${pal.badge}">${pct}%</span>
          </td>
        </tr>
      `;
    }).join('');

    const tableRowsHtml = rows.map(r => {
      const isFaltaCortar = r.abastecido.includes('FALTA CORTAR');
      const isForaQuadro = String(r.ordem).toUpperCase().includes('QUADRO');

      const statusCellClass = isFaltaCortar
        ? 'text-red-600 dark:text-red-400 font-black'
        : 'text-slate-900 dark:text-slate-100 font-bold';
      const qtdCellClass = isFaltaCortar
        ? 'text-red-600 dark:text-red-400 font-black'
        : 'text-slate-900 dark:text-white font-black';

      const ordemHtml = isForaQuadro
        ? `<span title="Fora de Quadro (OP ainda não oficializada no corte)" class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/90 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-[10px] font-extrabold">${r.ordem}</span>`
        : `<span class="font-mono font-bold text-slate-900 dark:text-white">${r.ordem}</span>`;

      const brandInfo = brandPalette[r.marca] || brandPalette['OUTRAS'];
      const marcaBadgeHtml = `<span class="px-2 py-0.5 rounded text-[10px] font-black tracking-wide ${brandInfo.badge}">${r.marca}</span>`;

      return `
        <tr onclick="openPlanoCorteOpSidebar(${r.rawIndex})" title="Clique para ver detalhes da OP ${r.ordem}"
          class="bg-white dark:bg-slate-900 hover:bg-blue-50/70 dark:hover:bg-slate-800/80 transition text-xs cursor-pointer">
          <td class="px-3 py-1.5 text-center font-excel font-bold text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${formatEmbarqueCurto(r.dtEmbarque)}</td>
          <td class="px-2.5 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${marcaBadgeHtml}</td>
          <td class="px-2.5 py-1.5 text-center font-excel font-bold text-slate-700 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.semana}</td>
          <td class="px-3 py-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.lote}</td>
          <td class="px-3 py-1.5 text-center border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${ordemHtml}</td>
          <td class="px-3 py-1.5 text-left font-bold text-slate-900 dark:text-white border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.nomeProduto}</td>
          <td class="px-3 py-1.5 text-left font-bold text-slate-700 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.modelo}</td>
          <td class="px-3 py-1.5 text-left ${statusCellClass} border-b border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.abastecido}</td>
          <td class="px-3 py-1.5 text-left font-medium text-slate-700 dark:text-slate-300 border-b border-r border-slate-200 dark:border-slate-800">${r.retornoMp}</td>
          <td class="px-3 py-1.5 text-right font-excel ${qtdCellClass} border-b border-slate-200 dark:border-slate-800 whitespace-nowrap">${r.qtd.toLocaleString('pt-BR')}</td>
        </tr>
      `;
    }).join('');

    return `
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <!-- FAIXA SUPERIOR DO MÊS -->
        <div class="px-5 py-3.5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-widest text-blue-400 block">Programação de Embarque</span>
            <h2 class="text-lg xl:text-xl font-black tracking-tight">
              ${group.title} • TOTAL DE <span class="text-amber-400 font-excel">${monthTotal.toLocaleString('pt-BR')}</span> PARES
            </h2>
          </div>
          <span class="px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-slate-200 self-start sm:self-center">
            ${rows.length} ordens programadas
          </span>
        </div>

        <!-- PAINEL ANALÍTICO 3D: STATUS DA OPERAÇÃO + VOLUME POR MARCA -->
        <div class="p-4 lg:p-5 bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 xl:grid-cols-2 gap-4">
          
          <!-- BLOCO 1: STATUS DA OPERAÇÃO + GRÁFICO 3D -->
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div class="md:col-span-7 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase">
                    <th class="px-3 py-2">Status da Operação</th>
                    <th class="px-3 py-2 text-right">Qtd. Prog.</th>
                    <th class="px-2.5 py-2 text-right">%</th>
                  </tr>
                </thead>
                <tbody>${statusRowsHtml}</tbody>
              </table>
            </div>
            <div class="md:col-span-5 flex flex-col items-center justify-center">
              <span class="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">Status (3D)</span>
              ${build3DPieChartSvg(statusChartItems, monthTotal, `st_${mIdx}`)}
            </div>
          </div>

          <!-- BLOCO 2: VOLUME POR MARCA + GRÁFICO 3D -->
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div class="md:col-span-7 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase">
                    <th class="px-3 py-2">Marca</th>
                    <th class="px-3 py-2 text-right">Volume</th>
                    <th class="px-3 py-2 text-right">Share %</th>
                  </tr>
                </thead>
                <tbody>${brandRowsHtml}</tbody>
              </table>
            </div>
            <div class="md:col-span-5 flex flex-col items-center justify-center">
              <span class="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">Participação por Marca (3D)</span>
              ${build3DPieChartSvg(brandChartItems, monthTotal, `br_${mIdx}`)}
            </div>
          </div>

        </div>

        <!-- TABELA DETALHADA DO MÊS -->
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="bg-slate-900 text-white text-[10px] uppercase tracking-wider">
                <th class="px-3 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Dt_Embarque</th>
                <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Marca</th>
                <th class="px-2.5 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Semana</th>
                <th class="px-3 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Lote (Cor do Talão)</th>
                <th class="px-3 py-2.5 text-center border-b border-r border-slate-700 whitespace-nowrap">Ordem</th>
                <th class="px-3 py-2.5 text-left border-b border-r border-slate-700 whitespace-nowrap">Nome Produto</th>
                <th class="px-3 py-2.5 text-left border-b border-r border-slate-700 whitespace-nowrap">Modelo</th>
                <th class="px-3 py-2.5 text-left border-b border-r border-slate-700 whitespace-nowrap">Abastecido</th>
                <th class="px-3 py-2.5 text-left border-b border-r border-slate-700 whitespace-nowrap">Retorno de Faturamento MP / Data de Chegada MP</th>
                <th class="px-3 py-2.5 text-right border-b border-slate-700 whitespace-nowrap">Qtd.</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
              <tr class="bg-slate-200/90 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-black">
                <td colspan="9" class="px-3 py-2 text-left border-r border-slate-300 dark:border-slate-700">Total Geral (${group.title})</td>
                <td class="px-3 py-2 text-right font-excel text-blue-700 dark:text-blue-300">${monthTotal.toLocaleString('pt-BR')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    `;
  }).join('');

  container.innerHTML = htmlBlocks;
}

/**
 * CAIXA SELETORA MULTI-SELEÇÃO DE MESES (ABA ENTREGA DO MÊS)
 */
function toggleEntregaMesMonthDropdown(event) {
  if (event) event.stopPropagation();
  const dd = document.getElementById('entregaMesMonthDropdown');
  if (!dd) return;
  const isHidden = dd.classList.contains('hidden');
  if (isHidden) {
    dd.classList.remove('hidden');
    renderEntregaMesMonthDropdownList();
  } else {
    dd.classList.add('hidden');
  }
}

function getAvailableEntregaMesMonths() {
  const mesesNomes = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
  ];
  const monthsMap = new Map();

  for (let i = 0, len = rawApiRecords.length; i < len; i++) {
    const item = rawApiRecords[i];
    const dtEmbarque = item._idx?.dtEmbarque || getStrictCleanDate(item.DT_EMBARQUE || item.DATA_EMBARQUE || item.EMBARQUE || '');
    if (!dtEmbarque) continue;

    const abastecido = item._idx?.abastecido || String(item['STATUS_DA_OPERAÇÃO_042'] || item.STATUS_DA_OPERACAO_042 || '').trim().toUpperCase();
    if (abastecido === 'APOIO FINALIZADO' || abastecido.includes('APOIO FINALIZADO')) continue;

    const qtd = parseNumericValue(item.QTD_PROGRAMADA || item['QTD._APOIO'] || item.QTD_A_CORTAR);
    if (qtd <= 0) continue;

    const parts = dtEmbarque.split('/');
    const mesIdx = parseInt(parts[1], 10) - 1;
    const anoStr = parts[2] && parts[2].length === 2 ? `20${parts[2]}` : (parts[2] || '2026');
    const key = `${anoStr}-${String(mesIdx + 1).padStart(2, '0')}`;
    const label = mesIdx >= 0 && mesIdx < 12 ? `${mesesNomes[mesIdx]} / ${anoStr}` : key;
    const shortLabel = mesIdx >= 0 && mesIdx < 12 ? mesesNomes[mesIdx] : key;

    if (!monthsMap.has(key)) {
      monthsMap.set(key, { key, label, shortLabel, totalPares: 0, totalOps: 0 });
    }
    const entry = monthsMap.get(key);
    entry.totalPares += qtd;
    entry.totalOps += 1;
  }

  return Array.from(monthsMap.values()).sort((a, b) => a.key.localeCompare(b.key));
}

function renderEntregaMesMonthDropdownList() {
  const listEl = document.getElementById('entregaMesMonthOptionsList');
  if (!listEl) return;

  const options = getAvailableEntregaMesMonths();
  if (options.length === 0) {
    listEl.innerHTML = `<div class="py-4 text-center text-xs text-slate-400">Nenhum mês disponível.</div>`;
    return;
  }

  listEl.innerHTML = options.map(opt => {
    const checked = selectedEntregaMesMonths.has(opt.key);
    return `
      <label class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs select-none transition">
        <div class="flex items-center space-x-2 min-w-0">
          <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleEntregaMesMonthOption('${opt.key}')"
            class="w-3.5 h-3.5 rounded accent-rose-600 cursor-pointer flex-shrink-0">
          <span class="truncate font-extrabold text-slate-800 dark:text-slate-200">${opt.label}</span>
        </div>
        <span class="text-[10.5px] font-excel font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
          ${opt.totalPares.toLocaleString('pt-BR')} prs
        </span>
      </label>
    `;
  }).join('');
}

function toggleEntregaMesMonthOption(monthKey) {
  if (selectedEntregaMesMonths.has(monthKey)) {
    selectedEntregaMesMonths.delete(monthKey);
  } else {
    selectedEntregaMesMonths.add(monthKey);
  }
  updateEntregaMesMonthSelectorBadge();
  rebuildTabData('entregaMes');
  renderCurrentTab();
}

function clearEntregaMesMonthFilter() {
  selectedEntregaMesMonths.clear();
  updateEntregaMesMonthSelectorBadge();
  renderEntregaMesMonthDropdownList();
  rebuildTabData('entregaMes');
  renderCurrentTab();
}

function updateEntregaMesMonthSelectorBadge() {
  const badge = document.getElementById('entregaMesMonthSelectorBadge');
  const label = document.getElementById('entregaMesMonthSelectorLabel');
  const count = selectedEntregaMesMonths.size;

  if (badge && label) {
    if (count > 0) {
      badge.textContent = count;
      badge.classList.remove('hidden');
      if (count === 1) {
        const onlyKey = Array.from(selectedEntregaMesMonths)[0];
        const found = getAvailableEntregaMesMonths().find(o => o.key === onlyKey);
        label.textContent = found ? found.shortLabel : onlyKey;
      } else {
        label.textContent = `${count} Meses`;
      }
    } else {
      badge.classList.add('hidden');
      label.textContent = 'Todos os Meses';
    }
  }
}


/**
 * RENDERIZAÇÃO DA ABA "PROGRAMAÇÃO" (MATRIZ INDUSTRIAL POR MARCA / CABEDAL / TEMPOS / SEMANAS POR MÊS)
 */
function openProgramacaoWeekSidebar(encodedLinha, encodedCabedal, weekKey, weekLabel, monthName) {
  const linha = decodeURIComponent(encodedLinha);
  const cabedal = decodeURIComponent(encodedCabedal);
  const targetEntry = dataProgramacao.find(r => r.linhaNova === linha && r.cabedal === cabedal);
  const targetRecords = (targetEntry && targetEntry.recordsByWeek && targetEntry.recordsByWeek[weekKey]) || [];

  document.getElementById('sbSubheader').textContent = `${monthName} • Semana ${weekLabel} • Linha ${linha}`;
  document.getElementById('sbModelo').textContent = cabedal;

  let sumTotal = 0;
  const listContainer = document.getElementById('sbOrdersList');
  listContainer.innerHTML = '';

  if (targetRecords.length === 0) {
    listContainer.innerHTML = `<div class="p-8 text-center text-slate-500 text-xs">Nenhuma ordem encontrada para esta semana.</div>`;
  } else {
    targetRecords.forEach((item, index) => {
      const qty = (programacaoSubTab === 'serigrafia') ? getSerigQty(item) : (programacaoSubTab === 'costura') ? getProdCosturaQty(item) : (programacaoSubTab === 'montagem') ? getProdMontagemQty(item) : getQtdApoioOnly(item);
      sumTotal += qty;
      const ordem = item.ORDEM || item.ORDEM_PRO || item.ORDEM_PRODUCAO || item.OP || `OP-${index + 1}`;
      const lote = item.LOTE || item.NUM_LOTE || '---';
      const descricao = item.DESCRICAO || item.NOME_PRODUTO || cabedal;
      const embarque = getStrictCleanDate(item.DT_EMBARQUE || item.DATA_EMBARQUE || item.EMBARQUE) || '---';
      const statusOp = String(item['STATUS_DA_OPERAÇÃO_042'] || item.STATUS_DA_OPERACAO_042 || item.ABASTECIDO || '---').trim();

      listContainer.insertAdjacentHTML('beforeend', `
        <div class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-3.5 space-y-2">
          <div class="flex items-center justify-between">
            <div class="flex items-center flex-wrap gap-1.5">
              <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 font-mono text-[11px] font-bold">OP: ${ordem}</span>
              <span class="text-[10px] text-slate-600 dark:text-slate-400 font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-1.5 py-0.5 rounded">Lote: ${lote}</span>
            </div>
            <span class="font-black text-slate-900 dark:text-white text-xs font-excel">${qty.toLocaleString('pt-BR')} prs</span>
          </div>
          <div class="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <div><span class="text-[10px] uppercase font-bold text-slate-400">Produto:</span> ${descricao}</div>
            <div class="flex items-center justify-between pt-1 text-[11px]">
              <span><strong class="text-slate-400 uppercase text-[10px]">Embarque:</strong> ${embarque}</span>
              <span class="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] font-bold">${statusOp}</span>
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

function saveProgramacaoCellEdit(encodedRowKey, field, rawVal) {
  const rowKey = decodeURIComponent(encodedRowKey);
  const entry = dataProgramacao.find(r => r.rowKey === rowKey);
  if (!entry) return;

  if (!programacaoUserOverrides[rowKey]) programacaoUserOverrides[rowKey] = {};

  const numericFields = ['metaApoio', 'metaSer', 'metaFreq', 'pessoas', 'freq', 'pessSer', 'pessFreq', 'pessFuse'];
  if (numericFields.includes(field)) {
    const cleanNumStr = String(rawVal || '').trim().replace(',', '.');
    const numVal = Number(cleanNumStr);
    const finalNum = !isNaN(numVal) && numVal >= 0 ? numVal : 0;
    entry[field] = finalNum;
    programacaoUserOverrides[rowKey][field] = finalNum;
  } else {
    const cleanStr = String(rawVal || '').trim().toUpperCase();
    entry[field] = cleanStr;
    programacaoUserOverrides[rowKey][field] = cleanStr;
  }

  try {
    localStorage.setItem(PROGRAMACAO_OVERRIDES_KEY, JSON.stringify(programacaoUserOverrides));
  } catch (e) {}
  renderTabProgramacao();
}

function startProgramacaoCellEdit(tdEl, encodedRowKey, field, isNumeric) {
  if (!tdEl || tdEl.querySelector('input, select')) return;
  const rowKey = decodeURIComponent(encodedRowKey);
  const entry = dataProgramacao.find(r => r.rowKey === rowKey);
  if (!entry) return;

  const currentVal = entry[field] !== undefined && entry[field] !== null ? String(entry[field]) : '';
  tdEl.innerHTML = '';

  if (field === 'fuse' || field === 'freqFlag') {
    const sel = document.createElement('select');
    sel.className = 'w-full h-6 px-1 text-[11px] font-black text-center bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-blue-600 rounded focus:outline-none';
    ['', 'SIM', 'NÃO'].forEach(optVal => {
      const opt = document.createElement('option');
      opt.value = optVal;
      opt.textContent = optVal || '-';
      if (currentVal.toUpperCase() === optVal) opt.selected = true;
      sel.appendChild(opt);
    });
    const commit = () => saveProgramacaoCellEdit(encodedRowKey, field, sel.value);
    sel.addEventListener('change', commit);
    sel.addEventListener('blur', commit);
    sel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') renderTabProgramacao();
    });
    tdEl.appendChild(sel);
    sel.focus();
    return;
  }

  if (field === 'familia') {
    const sel = document.createElement('select');
    sel.className = 'w-full h-6 px-1 text-[10.5px] font-black text-center bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-blue-600 rounded focus:outline-none';
    const baseOpts = ['ENSACADO', 'MONTADO', 'STRING', 'ENSACADO / STRING'];
    if (currentVal && !baseOpts.includes(currentVal.toUpperCase())) baseOpts.unshift(currentVal.toUpperCase());
    baseOpts.forEach(optVal => {
      const opt = document.createElement('option');
      opt.value = optVal;
      opt.textContent = optVal;
      if (currentVal.toUpperCase() === optVal) opt.selected = true;
      sel.appendChild(opt);
    });
    const commit = () => saveProgramacaoCellEdit(encodedRowKey, field, sel.value);
    sel.addEventListener('change', commit);
    sel.addEventListener('blur', commit);
    sel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') renderTabProgramacao();
    });
    tdEl.appendChild(sel);
    sel.focus();
    return;
  }

  const input = document.createElement('input');
  input.type = isNumeric ? 'number' : 'text';
  input.step = 'any';
  input.value = currentVal === '#N/A' ? '' : currentVal;
  input.className = 'w-full h-6 px-1 text-[11px] font-excel font-black text-center bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-blue-600 rounded focus:outline-none';

  let committed = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    saveProgramacaoCellEdit(encodedRowKey, field, input.value);
  };

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      committed = true;
      renderTabProgramacao();
    }
  });

  tdEl.appendChild(input);
  input.focus({ preventScroll: true });
  input.select();
}

let draggedProgramacaoRowKey = null;

function onProgramacaoDragStart(e, encodedRowKey) {
  draggedProgramacaoRowKey = decodeURIComponent(encodedRowKey);
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', draggedProgramacaoRowKey);
  }
  const tr = e.currentTarget;
  if (tr) tr.classList.add('opacity-50');
}

function onProgramacaoDragOver(e) {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  const tr = e.currentTarget;
  if (tr) tr.classList.add('ring-2', 'ring-blue-600', 'ring-inset');
}

function onProgramacaoDragLeave(e) {
  const tr = e.currentTarget;
  if (tr) tr.classList.remove('ring-2', 'ring-blue-600', 'ring-inset');
}

function onProgramacaoDrop(e, encodedTargetRowKey) {
  e.preventDefault();
  const tr = e.currentTarget;
  if (tr) tr.classList.remove('ring-2', 'ring-blue-600', 'ring-inset');
  const targetKey = decodeURIComponent(encodedTargetRowKey);
  const sourceKey = draggedProgramacaoRowKey || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
  draggedProgramacaoRowKey = null;

  if (!sourceKey || sourceKey === targetKey) return;

  const fromIdx = dataProgramacao.findIndex(r => r.rowKey === sourceKey);
  const toIdx = dataProgramacao.findIndex(r => r.rowKey === targetKey);
  if (fromIdx === -1 || toIdx === -1) return;

  const [moved] = dataProgramacao.splice(fromIdx, 1);
  dataProgramacao.splice(toIdx, 0, moved);

  programacaoCustomRowOrder = dataProgramacao.map(r => r.rowKey);
  try {
    localStorage.setItem(PROGRAMACAO_ROW_ORDER_KEY, JSON.stringify(programacaoCustomRowOrder));
  } catch (err) {}

  renderTabProgramacao();
}

function moveProgramacaoRowStep(encodedRowKey, direction) {
  const rowKey = decodeURIComponent(encodedRowKey);
  const idx = dataProgramacao.findIndex(r => r.rowKey === rowKey);
  if (idx === -1) return;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= dataProgramacao.length) return;

  const temp = dataProgramacao[idx];
  dataProgramacao[idx] = dataProgramacao[targetIdx];
  dataProgramacao[targetIdx] = temp;

  programacaoCustomRowOrder = dataProgramacao.map(r => r.rowKey);
  try {
    localStorage.setItem(PROGRAMACAO_ROW_ORDER_KEY, JSON.stringify(programacaoCustomRowOrder));
  } catch (err) {}

  renderTabProgramacao();
}

function getProgramacaoSummaryCell(scope, field, weekKey, defaultVal) {
  const subPrefix = (programacaoSubTab === 'serigrafia') ? 'SERIG::' : (programacaoSubTab === 'costura') ? 'COST::' : (programacaoSubTab === 'montagem') ? 'MONT::' : '';
  const k = `${subPrefix}${scope}|||${field}|||${weekKey}`;
  if (programacaoSummaryParams && programacaoSummaryParams[k] !== undefined && programacaoSummaryParams[k] !== '') {
    return Number(programacaoSummaryParams[k]);
  }
  const allK = `${subPrefix}${scope}|||${field}|||ALL`;
  if (programacaoSummaryParams && programacaoSummaryParams[allK] !== undefined && programacaoSummaryParams[allK] !== '') {
    return Number(programacaoSummaryParams[allK]);
  }
  return defaultVal;
}

function saveProgramacaoSummaryEdit(scope, field, weekKey, rawVal) {
  const subPrefix = (programacaoSubTab === 'serigrafia') ? 'SERIG::' : (programacaoSubTab === 'costura') ? 'COST::' : (programacaoSubTab === 'montagem') ? 'MONT::' : '';
  const k = `${subPrefix}${scope}|||${field}|||${weekKey}`;
  const cleanStr = String(rawVal || '').trim();
  if (cleanStr === '') {
    delete programacaoSummaryParams[k];
  } else {
    const normalized = (cleanStr.includes(',') && cleanStr.includes('.'))
      ? cleanStr.replace(/\./g, '').replace(',', '.')
      : cleanStr.replace(',', '.');
    const num = Number(normalized);
    programacaoSummaryParams[k] = !isNaN(num) && num >= 0 ? num : 0;
  }
  try {
    localStorage.setItem(PROGRAMACAO_SUMMARY_KEY, JSON.stringify(programacaoSummaryParams));
  } catch (e) {}
  renderTabProgramacao();
}

function startProgramacaoSummaryEdit(tdEl, scope, field, weekKey, currentVal) {
  if (!tdEl || tdEl.querySelector('input')) return;
  tdEl.innerHTML = '';
  const input = document.createElement('input');
  input.type = 'number';
  input.step = 'any';
  input.value = currentVal > 0 ? currentVal : '';
  input.className = 'w-full h-5 px-1 text-[10.5px] font-excel font-black text-center bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-blue-600 rounded focus:outline-none';

  let committed = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    saveProgramacaoSummaryEdit(scope, field, weekKey, input.value);
  };

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      committed = true;
      renderTabProgramacao();
    }
  });

  tdEl.appendChild(input);
  input.focus({ preventScroll: true });
  input.select();
}

function resetProgramacaoAutoSettings() {
  programacaoSummaryParams = {};
  try {
    localStorage.removeItem(PROGRAMACAO_SUMMARY_KEY);
  } catch (e) {}
  renderTabProgramacao();
}

let selectedBulkWeeksSet = new Set();

function toggleBulkWeekCheckbox(weekKey, isChecked) {
  if (isChecked) {
    selectedBulkWeeksSet.add(weekKey);
  } else {
    selectedBulkWeeksSet.delete(weekKey);
  }
  updateBulkWeeksCounter();
}

function selectAllBulkWeeks(selectAll) {
  selectedBulkWeeksSet.clear();
  if (selectAll) {
    programacaoWeeksList.forEach(w => selectedBulkWeeksSet.add(w.weekKey));
  }
  document.querySelectorAll('.bulk-week-checkbox').forEach(cb => {
    cb.checked = selectAll;
  });
  updateBulkWeeksCounter();
}

function updateBulkWeeksCounter() {
  const badge = document.getElementById('bulkWeeksSelectedBadge');
  if (!badge) return;
  const count = selectedBulkWeeksSet.size;
  badge.textContent = count > 0 ? `${count} selecionada(s)` : 'Nenhuma selecionada';
  badge.className = count > 0
    ? 'px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-extrabold'
    : 'px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-bold';
}

function applyBulkProgramacaoMetaCap(event) {
  if (event) event.preventDefault();
  const scope = document.getElementById('bulkScopeSelect')?.value || 'UMBRO';
  const metaValRaw = document.getElementById('bulkMetaInput')?.value;
  const capValRaw = document.getElementById('bulkCapInput')?.value;
  const diasValRaw = document.getElementById('bulkDiasInput')?.value;

  const targetWeeks = Array.from(selectedBulkWeeksSet);
  if (targetWeeks.length === 0) {
    const warnEl = document.getElementById('bulkWeeksWarningMsg');
    if (warnEl) warnEl.classList.remove('hidden');
    return;
  }

  const subPrefix = (programacaoSubTab === 'serigrafia') ? 'SERIG::' : (programacaoSubTab === 'costura') ? 'COST::' : (programacaoSubTab === 'montagem') ? 'MONT::' : '';
  if (metaValRaw !== undefined && String(metaValRaw).trim() !== '') {
    const numMeta = Number(String(metaValRaw).replace(',', '.'));
    if (!isNaN(numMeta) && numMeta >= 0) {
      targetWeeks.forEach(wk => {
        programacaoSummaryParams[`${subPrefix}${scope}|||metaDia|||${wk}`] = numMeta;
      });
    }
  }

  if (diasValRaw !== undefined && String(diasValRaw).trim() !== '') {
    const numDias = Number(String(diasValRaw).replace(',', '.'));
    if (!isNaN(numDias) && numDias >= 0) {
      targetWeeks.forEach(wk => {
        programacaoSummaryParams[`${subPrefix}GERAL|||diasUteis|||${wk}`] = numDias;
      });
    }
  }

  if (capValRaw !== undefined && String(capValRaw).trim() !== '') {
    const numCap = Number(String(capValRaw).replace(',', '.'));
    if (!isNaN(numCap) && numCap >= 0) {
      targetWeeks.forEach(wk => {
        programacaoSummaryParams[`${subPrefix}${scope}|||capacidade|||${wk}`] = numCap;
      });
    }
  }

  try {
    localStorage.setItem(PROGRAMACAO_SUMMARY_KEY, JSON.stringify(programacaoSummaryParams));
  } catch (e) {}

  renderTabProgramacao();
  openProgLevelingDrawer();
}

function saveDrawerInlineWeekEdit(scope, field, weekKey, rawVal) {
  const subPrefix = (programacaoSubTab === 'serigrafia') ? 'SERIG::' : (programacaoSubTab === 'costura') ? 'COST::' : (programacaoSubTab === 'montagem') ? 'MONT::' : '';
  const targetScope = (field === 'diasUteis') ? 'GERAL' : scope;
  const k = `${subPrefix}${targetScope}|||${field}|||${weekKey}`;
  const cleanStr = String(rawVal || '').trim();

  if (cleanStr === '') {
    delete programacaoSummaryParams[k];
  } else {
    const normalized = (cleanStr.includes(',') && cleanStr.includes('.'))
      ? cleanStr.replace(/\./g, '').replace(',', '.')
      : cleanStr.replace(',', '.');
    const num = Number(normalized);
    programacaoSummaryParams[k] = !isNaN(num) && num >= 0 ? num : 0;
  }

  try {
    localStorage.setItem(PROGRAMACAO_SUMMARY_KEY, JSON.stringify(programacaoSummaryParams));
  } catch (e) {}

  renderTabProgramacao();
  const listContainer = document.getElementById('bulkWeeksChecklistContainer');
  if (listContainer) {
    listContainer.innerHTML = renderBulkWeeksChecklistHtml(scope);
  }
}

function renderBulkWeeksChecklistHtml(scope = 'UMBRO') {
  const lv = computeProgramacaoLevelingData();
  const isGeral = (scope === 'GERAL');
  const bm = !isGeral ? lv.brandMatrices[scope] : null;

  return programacaoWeeksList.map((w, idx) => {
    const checked = selectedBulkWeeksSet.has(w.weekKey) ? 'checked' : '';
    const metaVal = isGeral ? Math.round(lv.genMetaArr[idx] || 0) : Math.round(bm?.metaDiaArr[idx] || 0);
    const diasVal = isGeral ? (lv.genDiasUteisArr[idx] || 0) : (bm?.diasUteisArr[idx] || 0);
    const capVal = isGeral ? Math.round(lv.genCapArr[idx] || 0) : Math.round(bm?.capArr[idx] || 0);

    const atrasoTag = w.isCompiledAtraso
      ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[8.5px] font-extrabold">Atraso</span>`
      : '';

    const editableInputsHtml = `
      <div onclick="event.stopPropagation()" class="flex items-center justify-end gap-1 flex-shrink-0 font-excel text-[10px]">
        ${atrasoTag}
        <label title="Editar Meta Dia (prs)" class="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800/70 focus-within:ring-2 focus-within:ring-blue-500">
          <span class="opacity-75 mr-0.5">M:</span>
          <input type="number" step="1" min="0" value="${metaVal}"
            onchange="saveDrawerInlineWeekEdit('${scope}', 'metaDia', '${w.weekKey}', this.value)"
            onkeydown="if(event.key==='Enter'){event.preventDefault(); this.blur();}"
            class="w-12 bg-transparent text-right font-black focus:outline-none text-blue-800 dark:text-blue-200">
        </label>
        <label title="Editar Dias Úteis" class="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 focus-within:ring-2 focus-within:ring-blue-500">
          <input type="number" step="any" min="0" value="${diasVal}"
            onchange="saveDrawerInlineWeekEdit('${scope}', 'diasUteis', '${w.weekKey}', this.value)"
            onkeydown="if(event.key==='Enter'){event.preventDefault(); this.blur();}"
            class="w-7 bg-transparent text-right font-black focus:outline-none text-slate-900 dark:text-white">
          <span class="opacity-75 ml-0.5">d</span>
        </label>
        <label title="Editar Capacidade Semanal" class="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/70 focus-within:ring-2 focus-within:ring-emerald-500">
          <span class="opacity-75 mr-0.5">Cap:</span>
          <input type="number" step="1" min="0" value="${capVal}"
            onchange="saveDrawerInlineWeekEdit('${scope}', 'capacidade', '${w.weekKey}', this.value)"
            onkeydown="if(event.key==='Enter'){event.preventDefault(); this.blur();}"
            class="w-14 bg-transparent text-right font-black focus:outline-none text-emerald-800 dark:text-emerald-200">
        </label>
      </div>
    `;

    return `
      <div class="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 select-none transition">
        <label class="flex items-center space-x-2 min-w-0 cursor-pointer flex-1">
          <input type="checkbox" value="${w.weekKey}" ${checked}
            onchange="toggleBulkWeekCheckbox('${w.weekKey}', this.checked)"
            class="bulk-week-checkbox w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer flex-shrink-0">
          <span class="text-[11.5px] font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
            ${w.monthName} — Sem. ${w.weekLabel}
          </span>
        </label>
        ${editableInputsHtml}
      </div>
    `;
  }).join('');
}

function onBulkScopeChange(newScope) {
  const listContainer = document.getElementById('bulkWeeksChecklistContainer');
  if (listContainer) {
    listContainer.innerHTML = renderBulkWeeksChecklistHtml(newScope);
  }
}

function openProgLevelingDrawer() {
  const drawer = document.getElementById('progLevelingDrawer');
  const backdrop = document.getElementById('progLevelingBackdrop');
  const body = document.getElementById('progLevelingDrawerBody');
  if (!drawer || !body) return;

  const prevScope = document.getElementById('bulkScopeSelect')?.value || 'UMBRO';

  // Mantém seleção anterior válida ou inicializa vazia para o usuário marcar as semanas desejadas
  const validKeys = new Set(programacaoWeeksList.map(w => w.weekKey));
  selectedBulkWeeksSet.forEach(k => {
    if (!validKeys.has(k)) selectedBulkWeeksSet.delete(k);
  });

  const weeksChecklistHtml = renderBulkWeeksChecklistHtml(prevScope);

  body.innerHTML = `
    <form onsubmit="applyBulkProgramacaoMetaCap(event)" class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">Sobrescrever Meta / Capacidade</span>
        <button type="button" onclick="resetProgramacaoAutoSettings(); openProgLevelingDrawer();" class="text-[10.5px] font-bold text-rose-600 hover:underline cursor-pointer">
          ↻ Restaurar Automático
        </button>
      </div>

      <div>
        <label class="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Marca / Escopo</label>
        <select id="bulkScopeSelect" onchange="onBulkScopeChange(this.value)" class="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2 font-bold text-slate-900 dark:text-white">
          <option value="UMBRO" ${prevScope === 'UMBRO' ? 'selected' : ''}>UMBRO</option>
          <option value="FILA" ${prevScope === 'FILA' ? 'selected' : ''}>FILA</option>
          <option value="ASICS" ${prevScope === 'ASICS' ? 'selected' : ''}>ASICS</option>
          <option value="GERAL" ${prevScope === 'GERAL' ? 'selected' : ''}>TOTAL GERAL</option>
        </select>
      </div>

      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label class="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">Semanas (selecione uma ou várias)</label>
          <span id="bulkWeeksSelectedBadge" class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-bold">
            ${selectedBulkWeeksSet.size > 0 ? `${selectedBulkWeeksSet.size} selecionada(s)` : 'Nenhuma selecionada'}
          </span>
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden">
          <div class="flex items-center justify-between px-2.5 py-1.5 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold">
            <button type="button" onclick="selectAllBulkWeeks(true)" class="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
              ✓ Marcar todas
            </button>
            <button type="button" onclick="selectAllBulkWeeks(false)" class="text-slate-500 hover:text-rose-600 hover:underline cursor-pointer">
              Limpar seleção
            </button>
          </div>
          <div id="bulkWeeksChecklistContainer" class="max-h-[42vh] min-h-[260px] overflow-y-auto p-1.5 space-y-1">
            ${weeksChecklistHtml}
          </div>
        </div>
        <p id="bulkWeeksWarningMsg" class="hidden text-[10.5px] font-bold text-rose-600">
          Selecione pelo menos uma semana acima para aplicar.
        </p>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div>
          <label class="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Meta Dia (prs)</label>
          <input type="number" id="bulkMetaInput" placeholder="Ex: 3500"
            class="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2 font-excel font-bold text-slate-900 dark:text-white">
        </div>
        <div>
          <label class="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Dias Úteis</label>
          <input type="number" step="any" id="bulkDiasInput" placeholder="Ex: 5"
            class="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2 font-excel font-bold text-slate-900 dark:text-white">
        </div>
        <div>
          <label class="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Capacidade Sem.</label>
          <input type="number" id="bulkCapInput" placeholder="Ex: 17500"
            class="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2 font-excel font-bold text-slate-900 dark:text-white">
        </div>
      </div>

      <button type="submit"
        class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-wider text-[11px] cursor-pointer shadow-xs transition">
        ✓ Aplicar Sobrescrita
      </button>
    </form>

    <div class="bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 rounded-2xl p-3.5 space-y-1.5">
      <div class="flex items-center space-x-2 text-rose-700 dark:text-rose-300 font-black text-[11px] uppercase">
        <span class="w-2.5 h-2.5 rounded-full bg-red-600"></span>
        <span>Regra de Alerta de Nivelamento</span>
      </div>
      <p class="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
        Sempre que o <strong>Saldo Programado</strong> ultrapassar a <strong>Capacidade</strong> da semana ou o <strong>Saldo Acumulado</strong> ficar negativo, a célula fica destacada em <strong>vermelho</strong> com o aviso <strong>"Precisa Nivelar"</strong>.
      </p>
    </div>
  `;

  if (backdrop) backdrop.classList.remove('hidden');
  setTimeout(() => {
    drawer.classList.remove('-translate-x-full');
  }, 10);
}

function closeProgLevelingDrawer() {
  const drawer = document.getElementById('progLevelingDrawer');
  const backdrop = document.getElementById('progLevelingBackdrop');
  if (drawer) drawer.classList.add('-translate-x-full');
  setTimeout(() => {
    if (backdrop) backdrop.classList.add('hidden');
  }, 300);
}

function computeProgramacaoLevelingData() {
  const numWeeks = programacaoWeeksList.length;
  const weekTotals = new Float64Array(numWeeks);
  const brandWeekTotals = {
    UMBRO: new Float64Array(numWeeks),
    FILA: new Float64Array(numWeeks),
    ASICS: new Float64Array(numWeeks)
  };
  let grandTotalAll = 0;

  dataProgramacao.forEach(r => {
    grandTotalAll += r.totalGeral;
    const brandUp = String(r.marca || '').toUpperCase();
    programacaoWeeksList.forEach((w, wIdx) => {
      const val = r.weeks[w.weekKey] || 0;
      weekTotals[wIdx] += val;
      if (brandWeekTotals[brandUp]) {
        brandWeekTotals[brandUp][wIdx] += val;
      }
    });
  });

  const isSerigSubTab = (programacaoSubTab === 'serigrafia');
  const autoBrandMetaDia = { UMBRO: 0, FILA: 0, ASICS: 0 };
  ['UMBRO', 'FILA', 'ASICS'].forEach(brand => {
    const linhasDaMarca = new Map();
    dataProgramacao.forEach(r => {
      if (String(r.marca || '').toUpperCase() === brand) {
        const ln = String(r.linhaNova || '').trim();
        if (ln && ln !== '---' && ln !== '#N/A') {
          const metaLinha = isSerigSubTab ? Number(r.metaSer || 960) : Number(r.metaApoio || 900);
          if (!linhasDaMarca.has(ln) || metaLinha > linhasDaMarca.get(ln)) {
            linhasDaMarca.set(ln, metaLinha);
          }
        }
      }
    });
    let sumMetasLinhas = 0;
    linhasDaMarca.forEach(v => { sumMetasLinhas += v; });
    const fallbackAuto = { UMBRO: 3500, FILA: 9500, ASICS: 3000 }[brand];
    autoBrandMetaDia[brand] = sumMetasLinhas > 0 ? sumMetasLinhas : fallbackAuto;
  });

  const getAutoWorkdaysForWeek = (w) => {
    if (w.isCompiledAtraso) return 0;
    if (w.weekNum === 51 || w.weekNum === 52 || w.weekNum === 1) return 4;
    if (w.weekNum === 7 || w.weekNum === 8) return 4;
    return 5;
  };

  const brandMatrices = {};
  ['UMBRO', 'FILA', 'ASICS'].forEach(brand => {
    const metaDiaArr = new Float64Array(numWeeks);
    const diasUteisArr = new Float64Array(numWeeks);
    const capArr = new Float64Array(numWeeks);
    const progArr = brandWeekTotals[brand];
    const mediaPondArr = new Float64Array(numWeeks);
    const saldoArr = new Float64Array(numWeeks);
    const saldoDiasArr = new Float64Array(numWeeks);
    const unLeveledFlags = new Array(numWeeks).fill(false);

    let sumMetaDia = 0;
    let sumCap = 0;
    let sumProg = 0;
    let totalDiasFuturos = 0;
    let runningSaldo = 0;

    programacaoWeeksList.forEach((w, i) => {
      const defMeta = autoBrandMetaDia[brand];
      const metaDia = getProgramacaoSummaryCell(brand, 'metaDia', w.weekKey, defMeta);
      const defDias = getAutoWorkdaysForWeek(w);
      const diasUteis = getProgramacaoSummaryCell('GERAL', 'diasUteis', w.weekKey, defDias);
      const defaultCap = diasUteis > 0 ? (metaDia * diasUteis) : 0;
      const cap = getProgramacaoSummaryCell(brand, 'capacidade', w.weekKey, defaultCap);

      metaDiaArr[i] = metaDia;
      diasUteisArr[i] = diasUteis;
      capArr[i] = cap;

      sumMetaDia += metaDia;
      sumCap += cap;
      sumProg += progArr[i];
      if (diasUteis > 0) totalDiasFuturos += diasUteis;

      runningSaldo = runningSaldo + cap - progArr[i];
      saldoArr[i] = runningSaldo;
      saldoDiasArr[i] = metaDia > 0 ? (runningSaldo / metaDia) : 0;

      if (runningSaldo < 0 || (progArr[i] > cap && progArr[i] > 0)) {
        unLeveledFlags[i] = true;
      }
    });

    let backlogAcum = 0;
    for (let i = 0; i < numWeeks; i++) {
      if (diasUteisArr[i] <= 0) {
        backlogAcum += progArr[i];
        mediaPondArr[i] = 0;
      } else {
        let remDays = 0;
        for (let j = i; j < numWeeks; j++) {
          if (diasUteisArr[j] > 0) remDays += diasUteisArr[j];
        }
        mediaPondArr[i] = remDays > 0 ? ((progArr[i] + backlogAcum) / remDays) : 0;
      }
    }

    const totalMediaPond = totalDiasFuturos > 0 ? (sumProg / totalDiasFuturos) : 0;
    const totalSaldoFinal = saldoArr[numWeeks - 1] || 0;
    const lastMetaDia = metaDiaArr[numWeeks - 1] || autoBrandMetaDia[brand];
    const totalSaldoDiasFinal = lastMetaDia > 0 ? (totalSaldoFinal / lastMetaDia) : 0;

    brandMatrices[brand] = {
      metaDiaArr,
      diasUteisArr,
      capArr,
      progArr,
      mediaPondArr,
      saldoArr,
      saldoDiasArr,
      unLeveledFlags,
      sumMetaDia,
      sumCap,
      sumProg,
      totalMediaPond,
      totalSaldoFinal,
      totalSaldoDiasFinal
    };
  });

  const genDiasUteisArr = new Float64Array(numWeeks);
  const genMediaSimplesArr = new Float64Array(numWeeks);
  const genMediaPondArr = new Float64Array(numWeeks);
  const genMetaArr = new Float64Array(numWeeks);
  const genCapArr = new Float64Array(numWeeks);
  const genSaldoArr = new Float64Array(numWeeks);
  const genSaldoDiasArr = new Float64Array(numWeeks);
  const genUnLeveledFlags = new Array(numWeeks).fill(false);

  let genTotalDias = 0;
  let genSumMeta = 0;
  let genSumCap = 0;
  let genRunningSaldo = 0;

  const activeBrandsForSum = (programacaoBrandFilter && programacaoBrandFilter !== 'TODAS')
    ? [programacaoBrandFilter]
    : ['UMBRO', 'FILA', 'ASICS'];

  programacaoWeeksList.forEach((w, i) => {
    const dias = getProgramacaoSummaryCell('GERAL', 'diasUteis', w.weekKey, getAutoWorkdaysForWeek(w));
    genDiasUteisArr[i] = dias;
    if (dias > 0) genTotalDias += dias;

    const sumBrandMetas = activeBrandsForSum.reduce((acc, b) => acc + (brandMatrices[b]?.metaDiaArr[i] || 0), 0);
    const meta = getProgramacaoSummaryCell('GERAL', 'metaDia', w.weekKey, sumBrandMetas);
    genMetaArr[i] = meta;
    genSumMeta += meta;

    const sumBrandCaps = activeBrandsForSum.reduce((acc, b) => acc + (brandMatrices[b]?.capArr[i] || 0), 0);
    const cap = getProgramacaoSummaryCell('GERAL', 'capacidade', w.weekKey, (dias > 0 ? sumBrandCaps : 0));
    genCapArr[i] = cap;
    genSumCap += cap;

    genMediaSimplesArr[i] = dias > 0 ? Math.round(weekTotals[i] / dias) : 0;

    genRunningSaldo = genRunningSaldo + cap - weekTotals[i];
    genSaldoArr[i] = genRunningSaldo;
    genSaldoDiasArr[i] = meta > 0 ? (genRunningSaldo / meta) : 0;

    if (genRunningSaldo < 0 || (weekTotals[i] > cap && weekTotals[i] > 0)) {
      genUnLeveledFlags[i] = true;
    }
  });

  let genBacklogAcum = 0;
  for (let i = 0; i < numWeeks; i++) {
    if (genDiasUteisArr[i] <= 0) {
      genBacklogAcum += weekTotals[i];
      genMediaPondArr[i] = 0;
    } else {
      let remDays = 0;
      for (let j = i; j < numWeeks; j++) {
        if (genDiasUteisArr[j] > 0) remDays += genDiasUteisArr[j];
      }
      genMediaPondArr[i] = remDays > 0 ? Math.round((weekTotals[i] + genBacklogAcum) / remDays) : 0;
    }
  }

  const genTotalMediaSimples = genTotalDias > 0 ? Math.round(grandTotalAll / genTotalDias) : 0;
  const genTotalMediaPond = genTotalDias > 0 ? Math.round(grandTotalAll / genTotalDias) : 0;
  const genTotalSaldoFinal = genSaldoArr[numWeeks - 1] || 0;
  const genLastMeta = genMetaArr[numWeeks - 1] || 16000;
  const genTotalSaldoDiasFinal = genLastMeta > 0 ? (genTotalSaldoFinal / genLastMeta) : 0;

  const brandsToShow = (programacaoBrandFilter && programacaoBrandFilter !== 'TODAS')
    ? [programacaoBrandFilter]
    : ['UMBRO', 'FILA', 'ASICS'];

  return {
    numWeeks,
    weekTotals,
    grandTotalAll,
    isSerigSubTab,
    autoBrandMetaDia,
    brandMatrices,
    genDiasUteisArr,
    genMediaSimplesArr,
    genMediaPondArr,
    genMetaArr,
    genCapArr,
    genSaldoArr,
    genSaldoDiasArr,
    genUnLeveledFlags,
    genTotalDias,
    genSumMeta,
    genSumCap,
    genTotalMediaSimples,
    genTotalMediaPond,
    genTotalSaldoFinal,
    genTotalSaldoDiasFinal,
    brandsToShow
  };
}

function renderTabProgramacao() {
  const container = document.getElementById('cardsFeedContainer');
  const prevWrapper = container.querySelector('.desktop-matrix-wrapper');
  const savedScrollTop = prevWrapper ? prevWrapper.scrollTop : 0;
  const savedScrollLeft = prevWrapper ? prevWrapper.scrollLeft : 0;

  const brandSelEl = document.getElementById('programacaoBrandSelect');
  if (brandSelEl && brandSelEl.value !== (programacaoBrandFilter || 'TODAS')) {
    brandSelEl.value = programacaoBrandFilter || 'TODAS';
  }

  container.className = "pb-1";
  document.getElementById('subFilterRetorno')?.classList.add('hidden');

  if (dataProgramacao.length === 0) {
    document.getElementById('sectionFeedTitle').textContent = `Visão Heijunka (0 Modelos)`;
    container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-500 text-xs">Nenhum registro encontrado na Programação para o filtro selecionado.</div>`;
    return;
  }

  // Agrupa semanas por mês mantendo a ordem cronológica
  const monthGroups = [];
  programacaoWeeksList.forEach(w => {
    let last = monthGroups[monthGroups.length - 1];
    if (!last || last.monthSortKey !== w.monthSortKey) {
      last = { monthSortKey: w.monthSortKey, monthName: w.monthName, weeks: [] };
      monthGroups.push(last);
    }
    last.weeks.push(w);
  });

  const getBrandRowTheme = (marca, idx) => {
    const m = String(marca || '').toUpperCase();
    if (m === 'UMBRO') {
      return idx % 2 === 0
        ? { brandBg: 'bg-amber-400 text-slate-950', rowBg: 'bg-amber-300/95 dark:bg-amber-900/45 text-slate-950 dark:text-amber-50', cabedalBg: 'bg-amber-300 dark:bg-amber-900/65 text-slate-950 dark:text-amber-50' }
        : { brandBg: 'bg-amber-400 text-slate-950', rowBg: 'bg-amber-200/95 dark:bg-amber-950/55 text-slate-950 dark:text-amber-100', cabedalBg: 'bg-amber-200 dark:bg-amber-950/75 text-slate-950 dark:text-amber-100' };
    }
    if (m === 'FILA') {
      return idx % 2 === 0
        ? { brandBg: 'bg-blue-600 text-white', rowBg: 'bg-blue-200/90 dark:bg-blue-900/45 text-slate-950 dark:text-blue-50', cabedalBg: 'bg-blue-200 dark:bg-blue-900/65 text-slate-950 dark:text-blue-50' }
        : { brandBg: 'bg-blue-600 text-white', rowBg: 'bg-blue-100/95 dark:bg-blue-950/55 text-slate-950 dark:text-blue-100', cabedalBg: 'bg-blue-100 dark:bg-blue-950/75 text-slate-950 dark:text-blue-100' };
    }
    if (m === 'ASICS') {
      return idx % 2 === 0
        ? { brandBg: 'bg-lime-500 text-slate-950', rowBg: 'bg-lime-300/90 dark:bg-lime-900/45 text-slate-950 dark:text-lime-50', cabedalBg: 'bg-lime-300 dark:bg-lime-900/65 text-slate-950 dark:text-lime-50' }
        : { brandBg: 'bg-lime-500 text-slate-950', rowBg: 'bg-lime-200/90 dark:bg-lime-950/55 text-slate-950 dark:text-lime-100', cabedalBg: 'bg-lime-200 dark:bg-lime-950/75 text-slate-950 dark:text-lime-100' };
    }
    return idx % 2 === 0
      ? { brandBg: 'bg-slate-600 text-white', rowBg: 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100', cabedalBg: 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100' }
      : { brandBg: 'bg-slate-600 text-white', rowBg: 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-200', cabedalBg: 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-200' };
  };

  const fmtOne = (val) => {
    const n = Number(val || 0);
    return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  };

  // =========================================================================
  // 1. CÁLCULO AUTOMÁTICO DO NIVELAMENTO POR MARCA E CONSOLIDADO GERAL
  // =========================================================================
  const numWeeks = programacaoWeeksList.length;
  const weekTotals = new Float64Array(numWeeks);
  const brandWeekTotals = {
    UMBRO: new Float64Array(numWeeks),
    FILA: new Float64Array(numWeeks),
    ASICS: new Float64Array(numWeeks)
  };
  let grandTotalAll = 0;

  dataProgramacao.forEach(r => {
    grandTotalAll += r.totalGeral;
    const brandUp = String(r.marca || '').toUpperCase();
    programacaoWeeksList.forEach((w, wIdx) => {
      const val = r.weeks[w.weekKey] || 0;
      weekTotals[wIdx] += val;
      if (brandWeekTotals[brandUp]) {
        brandWeekTotals[brandUp][wIdx] += val;
      }
    });
  });

  const isSerigSubTab = (programacaoSubTab === 'serigrafia');
  const autoBrandMetaDia = { UMBRO: 0, FILA: 0, ASICS: 0 };
  ['UMBRO', 'FILA', 'ASICS'].forEach(brand => {
    const linhasDaMarca = new Map();
    dataProgramacao.forEach(r => {
      if (String(r.marca || '').toUpperCase() === brand) {
        const ln = String(r.linhaNova || '').trim();
        if (ln && ln !== '---' && ln !== '#N/A') {
          const metaLinha = isSerigSubTab ? Number(r.metaSer || 960) : Number(r.metaApoio || 900);
          if (!linhasDaMarca.has(ln) || metaLinha > linhasDaMarca.get(ln)) {
            linhasDaMarca.set(ln, metaLinha);
          }
        }
      }
    });
    let sumMetasLinhas = 0;
    linhasDaMarca.forEach(v => { sumMetasLinhas += v; });
    const fallbackAuto = { UMBRO: 3500, FILA: 9500, ASICS: 3000 }[brand];
    autoBrandMetaDia[brand] = sumMetasLinhas > 0 ? sumMetasLinhas : fallbackAuto;
  });

  // Helper que retorna a Meta Dia vigente da marca (refletindo edições manuais/sobrescritas imediatamente)
  const getEffectiveBrandMetaDiaDisplay = (brand) => {
    const bm = brandMatrices[brand];
    if (bm && bm.metaDiaArr && bm.metaDiaArr.length > 0) {
      // Se o usuário editou alguma semana ou aplicou sobrescrita, mostra o valor ativo mais recente
      const futureIdx = programacaoWeeksList.findIndex(w => !w.isCompiledAtraso);
      const refIdx = futureIdx !== -1 ? futureIdx : 0;
      return bm.metaDiaArr[refIdx] || autoBrandMetaDia[brand];
    }
    return autoBrandMetaDia[brand];
  };

  const getAutoWorkdaysForWeek = (w) => {
    if (w.isCompiledAtraso) return 0;
    if (w.weekNum === 51 || w.weekNum === 52 || w.weekNum === 1) return 4;
    if (w.weekNum === 7 || w.weekNum === 8) return 4;
    return 5;
  };

  const brandMatrices = {};
  ['UMBRO', 'FILA', 'ASICS'].forEach(brand => {
    const metaDiaArr = new Float64Array(numWeeks);
    const diasUteisArr = new Float64Array(numWeeks);
    const capArr = new Float64Array(numWeeks);
    const progArr = brandWeekTotals[brand];
    const mediaPondArr = new Float64Array(numWeeks);
    const saldoArr = new Float64Array(numWeeks);
    const saldoDiasArr = new Float64Array(numWeeks);
    const unLeveledFlags = new Array(numWeeks).fill(false);

    let sumMetaDia = 0;
    let sumCap = 0;
    let sumProg = 0;
    let totalDiasFuturos = 0;
    let runningSaldo = 0;

    programacaoWeeksList.forEach((w, i) => {
      const defMeta = autoBrandMetaDia[brand];
      const metaDia = getProgramacaoSummaryCell(brand, 'metaDia', w.weekKey, defMeta);
      const defDias = getAutoWorkdaysForWeek(w);
      const diasUteis = getProgramacaoSummaryCell('GERAL', 'diasUteis', w.weekKey, defDias);
      const defaultCap = diasUteis > 0 ? (metaDia * diasUteis) : 0;
      const cap = getProgramacaoSummaryCell(brand, 'capacidade', w.weekKey, defaultCap);

      metaDiaArr[i] = metaDia;
      diasUteisArr[i] = diasUteis;
      capArr[i] = cap;

      sumMetaDia += metaDia;
      sumCap += cap;
      sumProg += progArr[i];
      if (diasUteis > 0) totalDiasFuturos += diasUteis;

      runningSaldo = runningSaldo + cap - progArr[i];
      saldoArr[i] = runningSaldo;
      saldoDiasArr[i] = metaDia > 0 ? (runningSaldo / metaDia) : 0;

      if (runningSaldo < 0 || (progArr[i] > cap && progArr[i] > 0)) {
        unLeveledFlags[i] = true;
      }
    });

    let backlogAcum = 0;
    for (let i = 0; i < numWeeks; i++) {
      if (diasUteisArr[i] <= 0) {
        backlogAcum += progArr[i];
        mediaPondArr[i] = 0;
      } else {
        let remDays = 0;
        for (let j = i; j < numWeeks; j++) {
          if (diasUteisArr[j] > 0) remDays += diasUteisArr[j];
        }
        mediaPondArr[i] = remDays > 0 ? ((progArr[i] + backlogAcum) / remDays) : 0;
      }
    }

    const totalMediaPond = totalDiasFuturos > 0 ? (sumProg / totalDiasFuturos) : 0;
    const totalSaldoFinal = saldoArr[numWeeks - 1] || 0;
    const lastMetaDia = metaDiaArr[numWeeks - 1] || autoBrandMetaDia[brand];
    const totalSaldoDiasFinal = lastMetaDia > 0 ? (totalSaldoFinal / lastMetaDia) : 0;

    brandMatrices[brand] = {
      metaDiaArr,
      diasUteisArr,
      capArr,
      progArr,
      mediaPondArr,
      saldoArr,
      saldoDiasArr,
      unLeveledFlags,
      sumMetaDia,
      sumCap,
      sumProg,
      totalMediaPond,
      totalSaldoFinal,
      totalSaldoDiasFinal
    };
  });

  // Bloco Consolidado Geral
  const genDiasUteisArr = new Float64Array(numWeeks);
  const genMediaSimplesArr = new Float64Array(numWeeks);
  const genMediaPondArr = new Float64Array(numWeeks);
  const genMetaArr = new Float64Array(numWeeks);
  const genCapArr = new Float64Array(numWeeks);
  const genSaldoArr = new Float64Array(numWeeks);
  const genSaldoDiasArr = new Float64Array(numWeeks);
  const genUnLeveledFlags = new Array(numWeeks).fill(false);

  let genTotalDias = 0;
  let genSumMeta = 0;
  let genSumCap = 0;
  let genRunningSaldo = 0;

  const activeBrandsForSum = (programacaoBrandFilter && programacaoBrandFilter !== 'TODAS')
    ? [programacaoBrandFilter]
    : ['UMBRO', 'FILA', 'ASICS'];

  programacaoWeeksList.forEach((w, i) => {
    const dias = getProgramacaoSummaryCell('GERAL', 'diasUteis', w.weekKey, getAutoWorkdaysForWeek(w));
    genDiasUteisArr[i] = dias;
    if (dias > 0) genTotalDias += dias;

    const sumBrandMetas = activeBrandsForSum.reduce((acc, b) => acc + (brandMatrices[b]?.metaDiaArr[i] || 0), 0);
    const meta = getProgramacaoSummaryCell('GERAL', 'metaDia', w.weekKey, sumBrandMetas);
    genMetaArr[i] = meta;
    genSumMeta += meta;

    const sumBrandCaps = activeBrandsForSum.reduce((acc, b) => acc + (brandMatrices[b]?.capArr[i] || 0), 0);
    const cap = getProgramacaoSummaryCell('GERAL', 'capacidade', w.weekKey, (dias > 0 ? sumBrandCaps : 0));
    genCapArr[i] = cap;
    genSumCap += cap;

    genMediaSimplesArr[i] = dias > 0 ? Math.round(weekTotals[i] / dias) : 0;

    genRunningSaldo = genRunningSaldo + cap - weekTotals[i];
    genSaldoArr[i] = genRunningSaldo;
    genSaldoDiasArr[i] = meta > 0 ? (genRunningSaldo / meta) : 0;

    if (genRunningSaldo < 0 || (weekTotals[i] > cap && weekTotals[i] > 0)) {
      genUnLeveledFlags[i] = true;
    }
  });

  let genBacklogAcum = 0;
  for (let i = 0; i < numWeeks; i++) {
    if (genDiasUteisArr[i] <= 0) {
      genBacklogAcum += weekTotals[i];
      genMediaPondArr[i] = 0;
    } else {
      let remDays = 0;
      for (let j = i; j < numWeeks; j++) {
        if (genDiasUteisArr[j] > 0) remDays += genDiasUteisArr[j];
      }
      genMediaPondArr[i] = remDays > 0 ? Math.round((weekTotals[i] + genBacklogAcum) / remDays) : 0;
    }
  }

  const genTotalMediaSimples = genTotalDias > 0 ? Math.round(grandTotalAll / genTotalDias) : 0;
  const genTotalMediaPond = genTotalDias > 0 ? Math.round(grandTotalAll / genTotalDias) : 0;
  const genTotalSaldoFinal = genSaldoArr[numWeeks - 1] || 0;
  const genLastMeta = genMetaArr[numWeeks - 1] || 16000;
  const genTotalSaldoDiasFinal = genLastMeta > 0 ? (genTotalSaldoFinal / genLastMeta) : 0;

  const subTabLabelsMap = {
    apoio:      'Visão Heijunka - Apoio (Qtd._Apoio)',
    serigrafia: 'Visão Heijunka - Serigrafia (Serig_Saldo)',
    costura:    'Visão Heijunka - Costura (Prod_Costura)',
    montagem:   'Visão Heijunka - Montagem (Prod._Monta.)'
  };
  const subTabLabel = subTabLabelsMap[programacaoSubTab] || subTabLabelsMap.apoio;
  const unLeveledWeeksCount = genUnLeveledFlags.filter(Boolean).length;
  document.getElementById('sectionFeedTitle').textContent = unLeveledWeeksCount > 0
    ? `${subTabLabel} (${dataProgramacao.length} Modelos) • ⚠️ ${unLeveledWeeksCount} semana(s) precisam de nivelamento`
    : `${subTabLabel} (${dataProgramacao.length} Modelos) • ✓ Nivelamento OK`;

  // =========================================================================
  // MODO MOBILE / TABLET (< 1024px): CARDS INTERATIVOS DE PROGRAMAÇÃO + NIVELAMENTO
  // =========================================================================
  if (layoutMode === 'cards') {
    container.className = "space-y-4 pb-16";

    const brandCardsMobileHtml = brandsToShow.map(brand => {
      const bm = brandMatrices[brand];
      const brandUnlevCount = bm.unLeveledFlags.filter(Boolean).length;
      const effMeta = Math.round(getEffectiveBrandMetaDiaDisplay(brand));
      const palette = {
        UMBRO: { header: 'bg-amber-400 text-slate-950', border: 'border-amber-400/70' },
        FILA:  { header: 'bg-blue-600 text-white', border: 'border-blue-500/70' },
        ASICS: { header: 'bg-lime-500 text-slate-950', border: 'border-lime-500/70' }
      }[brand] || { header: 'bg-slate-800 text-white', border: 'border-slate-700' };

      const weekPillsHtml = programacaoWeeksList.map((w, i) => {
        const prog = Math.round(bm.progArr[i] || 0);
        const cap = Math.round(bm.capArr[i] || 0);
        const saldoD = bm.saldoDiasArr[i] || 0;
        const isUnlev = bm.unLeveledFlags[i];
        if (prog <= 0 && cap <= 0) return '';

        const pillBg = isUnlev
          ? 'bg-red-600 text-white border-red-800'
          : 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white border-slate-200 dark:border-slate-800';

        return `
          <div onclick="openProgLevelingDrawer()" class="flex-shrink-0 rounded-xl border ${pillBg} px-2.5 py-1.5 text-center min-w-[78px] cursor-pointer active:scale-95 transition">
            <span class="text-[9px] font-bold uppercase opacity-80 block">${w.monthName.slice(0, 3)} • S${w.weekLabel}</span>
            <span class="text-xs font-black font-excel block">${prog.toLocaleString('pt-BR')}</span>
            <span class="text-[9px] font-excel block ${isUnlev ? 'text-amber-200 font-black' : 'text-blue-600 dark:text-blue-400 font-bold'}">
              ${isUnlev ? '⚠ Nivelar' : `Saldo: ${fmtSaldoDias(saldoD)}d`}
            </span>
          </div>
        `;
      }).join('');

      return `
        <div class="bg-white dark:bg-slate-900 border ${palette.border} rounded-2xl overflow-hidden shadow-xs">
          <div class="${palette.header} px-4 py-2.5 flex items-center justify-between">
            <div>
              <span class="font-black text-sm tracking-wider">${brand}</span>
              <span class="text-[11px] font-bold font-excel block opacity-90">Meta Dia: ${effMeta.toLocaleString('pt-BR')} prs/d</span>
            </div>
            <div class="flex items-center gap-2">
              ${brandUnlevCount > 0
                ? `<span class="px-2 py-0.5 rounded-full bg-red-600 text-white text-[9.5px] font-black uppercase">⚠ ${brandUnlevCount} sem.</span>`
                : `<span class="px-2 py-0.5 rounded-full bg-black/15 text-[9.5px] font-extrabold uppercase">✓ OK</span>`}
              <button type="button" onclick="openProgLevelingDrawer()"
                class="px-2.5 py-1 rounded-lg bg-slate-950/85 text-white text-[10px] font-black uppercase cursor-pointer">
                ✎ Editar
              </button>
            </div>
          </div>
          <div class="p-3 space-y-2.5">
            <div class="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div class="bg-slate-50 dark:bg-slate-950 rounded-xl p-2 border border-slate-200/80 dark:border-slate-800">
                <span class="text-[9.5px] text-slate-400 font-bold uppercase block">Programado</span>
                <span class="font-black font-excel text-slate-900 dark:text-white">${Math.round(bm.sumProg).toLocaleString('pt-BR')}</span>
              </div>
              <div class="bg-slate-50 dark:bg-slate-950 rounded-xl p-2 border border-slate-200/80 dark:border-slate-800">
                <span class="text-[9.5px] text-slate-400 font-bold uppercase block">Capacidade</span>
                <span class="font-black font-excel text-slate-900 dark:text-white">${Math.round(bm.sumCap).toLocaleString('pt-BR')}</span>
              </div>
              <div class="rounded-xl p-2 ${bm.totalSaldoFinal < 0 ? 'bg-red-600 text-white' : 'bg-blue-600 text-white'}">
                <span class="text-[9.5px] font-bold uppercase opacity-90 block">Saldo Dias</span>
                <span class="font-black font-excel">${fmtSaldoDias(bm.totalSaldoDiasFinal)} d</span>
              </div>
            </div>
            <div class="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
              ${weekPillsHtml}
            </div>
          </div>
        </div>
      `;
    }).join('');

    const modelCardsMobileHtml = dataProgramacao.map(r => {
      const mUp = String(r.marca || '').toUpperCase();
      const badgeCls = mUp === 'UMBRO'
        ? 'bg-amber-400 text-slate-950'
        : mUp === 'FILA'
          ? 'bg-blue-600 text-white'
          : mUp === 'ASICS'
            ? 'bg-lime-500 text-slate-950'
            : 'bg-slate-700 text-white';

      const weekChips = programacaoWeeksList.map(w => {
        const val = r.weeks[w.weekKey] || 0;
        if (val <= 0) return '';
        return `
          <button type="button" onclick="openProgramacaoWeekSidebar('${encodeURIComponent(r.linhaNova)}', '${encodeURIComponent(r.cabedal)}', '${w.weekKey}', '${w.weekLabel}', '${w.monthName}')"
            class="flex-shrink-0 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 active:scale-95 transition rounded-xl px-2.5 py-1.5 text-center min-w-[68px] cursor-pointer">
            <span class="text-[9.5px] font-bold text-slate-500 dark:text-slate-400 block">${w.monthName.slice(0, 3)} S${w.weekLabel}</span>
            <span class="text-xs font-black text-slate-900 dark:text-white font-excel block">${val.toLocaleString('pt-BR')}</span>
          </button>
        `;
      }).join('');

      return `
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <div class="space-y-1 min-w-0">
              <div class="flex items-center flex-wrap gap-1.5">
                <span class="px-2 py-0.5 rounded text-[10px] font-black ${badgeCls}">${r.marca}</span>
                <span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold font-excel text-slate-700 dark:text-slate-300">Linha ${r.linhaNova}</span>
                <span class="text-[10px] font-bold text-slate-500">${r.familia}</span>
              </div>
              <h3 class="text-sm font-black text-slate-900 dark:text-white leading-snug">${r.cabedal}</h3>
            </div>
            <div class="text-right flex-shrink-0">
              <span class="text-lg font-black text-blue-600 dark:text-blue-400 font-excel block">${r.totalGeral.toLocaleString('pt-BR')}</span>
              <span class="text-[9.5px] font-bold text-slate-400">prs</span>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-1.5 text-center text-[10px] bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2">
            <div>
              <span class="text-slate-400 font-bold block">Meta Ap.</span>
              <span class="font-black font-excel text-slate-900 dark:text-white">${Number(r.metaApoio || 0).toLocaleString('pt-BR')}</span>
            </div>
            <div>
              <span class="text-slate-400 font-bold block">Pessoas</span>
              <span class="font-black font-excel text-slate-900 dark:text-white">${fmtOne(r.pessoas)}</span>
            </div>
            <div>
              <span class="text-slate-400 font-bold block">Freq</span>
              <span class="font-black font-excel text-slate-900 dark:text-white">${r.freq || 0}</span>
            </div>
            <div>
              <span class="text-slate-400 font-bold block">Meta Ser.</span>
              <span class="font-black font-excel text-slate-900 dark:text-white">${Number(r.metaSer || 0).toLocaleString('pt-BR')}</span>
            </div>
          </div>

          <div class="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            ${weekChips}
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center justify-between px-1">
          <span class="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Nivelamento por Marca</span>
          <button type="button" onclick="openProgLevelingDrawer()"
            class="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-[10.5px] uppercase tracking-wide shadow-xs cursor-pointer">
            ✎ Sobrescrever Meta / Cap.
          </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          ${brandCardsMobileHtml}
        </div>
      </div>

      <div class="space-y-2.5 pt-2">
        <span class="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 block">
          Modelos Programados (${dataProgramacao.length})
        </span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${modelCardsMobileHtml}
        </div>
      </div>
    `;
    return;
  }

  // =========================================================================
  // 2. CABEÇALHO DA TABELA SUPERIOR (SEM A COLUNA NIVELAR — MARCA + CABEDAL + DADOS)
  // =========================================================================
  const thRow1 = `
    <tr class="bg-slate-900 text-white text-[10px] uppercase tracking-wider">
      <th rowspan="2" class="sticky-col-1 bg-slate-900 px-2 py-2 text-center border-b border-r border-slate-700" style="width: 96px; min-width: 96px;">MARCA</th>
      <th rowspan="2" class="sticky-col-2 bg-slate-900 px-3 py-2 text-left border-b border-r border-slate-700" style="width: 215px; min-width: 215px;">Cabedal</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 66px;" title="Clique para editar">META<br>APOIO ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 62px;" title="Clique para editar">META<br>SER. ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 62px;" title="Clique para editar">META<br>FREQ. ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700" style="width: 66px;" title="Clique para editar">PESSOAS ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700" style="width: 52px;" title="Clique para editar">FREQ ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 56px;" title="Clique para editar">PESS.<br>SER. ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 56px;" title="Clique para editar">PESS.<br>FREQ. ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 56px;" title="Clique para editar">PESS.<br>FUSE ✎</th>
      <th rowspan="2" class="px-2.5 py-2 text-center border-b border-r border-slate-700" style="width: 115px;" title="Clique para editar">Família ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700" style="width: 54px;" title="Clique para editar">FUSE ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700" style="width: 54px;" title="Clique para editar">Freq. ✎</th>
      <th rowspan="2" class="px-2 py-2 text-center border-b border-r border-slate-700 leading-tight" style="width: 74px;" title="Clique para editar Linha Nova">Linha<br>Nova ✎</th>
      ${monthGroups.map(mg => `
        <th colspan="${mg.weeks.length}" class="px-2 py-1.5 text-center border-b border-r border-slate-600 bg-slate-800 text-amber-300 font-black">
          ${mg.monthName}
        </th>
      `).join('')}
      <th rowspan="2" class="px-3 py-2 text-center border-b border-slate-700 bg-blue-950 text-blue-300" style="width: 86px;">Geral</th>
    </tr>
  `;

  const thRow2 = `
    <tr class="bg-red-600 text-white text-[10.5px] font-black">
      ${programacaoWeeksList.map(w => w.isCompiledAtraso ? `
        <th class="px-2 py-1 text-center border-b border-r border-amber-700 bg-amber-500 text-slate-950 font-excel font-black" style="width: 62px;" title="${w.monthName} - Semana ${w.weekLabel} (Atraso)">
          ${w.weekLabel}
        </th>
      ` : `
        <th class="px-2 py-1 text-center border-b border-r border-red-800 bg-red-600 text-white font-excel" style="width: 58px;" title="${w.monthName} - Semana ${w.weekLabel}">
          ${w.weekLabel}
        </th>
      `).join('')}
    </tr>
  `;

  // =========================================================================
  // 3. LINHAS DE MODELOS (14 COLUNAS FIXAS + SEMANAS + GERAL)
  // =========================================================================
  const tbody = dataProgramacao.map((r, idx) => {
    const theme = getBrandRowTheme(r.marca, idx);
    const encKey = encodeURIComponent(r.rowKey);

    const weekCells = programacaoWeeksList.map((w) => {
      const val = r.weeks[w.weekKey] || 0;
      if (val > 0) {
        return `<td onclick="openProgramacaoWeekSidebar('${encodeURIComponent(r.linhaNova)}', '${encodeURIComponent(r.cabedal)}', '${w.weekKey}', '${w.weekLabel}', '${w.monthName}')"
          title="Clique para ver OPs (${w.monthName} - Sem. ${w.weekLabel})"
          class="px-2 py-1.5 text-center border-b border-r border-slate-400/50 dark:border-slate-700 font-excel font-extrabold cursor-pointer hover:bg-purple-600 hover:text-white transition">
          ${val.toLocaleString('pt-BR')}
        </td>`;
      }
      return `<td class="px-2 py-1.5 text-center border-b border-r border-slate-400/40 dark:border-slate-800 font-excel opacity-40">-</td>`;
    }).join('');

    const editableCellClass = "cursor-pointer hover:ring-2 hover:ring-blue-600 hover:ring-inset transition select-none";

    return `
      <tr draggable="true"
        ondragstart="onProgramacaoDragStart(event, '${encKey}')"
        ondragover="onProgramacaoDragOver(event)"
        ondragleave="onProgramacaoDragLeave(event)"
        ondrop="onProgramacaoDrop(event, '${encKey}')"
        class="${theme.rowBg} text-xs transition hover:brightness-95">
        <td class="sticky-col-1 ${theme.brandBg} px-1.5 py-1.5 text-center font-black border-b border-r border-slate-400/60 dark:border-slate-700 whitespace-nowrap">
          <div class="flex items-center justify-between gap-1">
            <span class="cursor-grab active:cursor-grabbing opacity-75 hover:opacity-100 text-[11px]" title="Arraste para mover esta linha">⋮⋮</span>
            <span class="truncate">${r.marca}</span>
            <span class="inline-flex flex-col leading-none">
              <button type="button" onclick="moveProgramacaoRowStep('${encKey}', -1)" title="Mover linha para cima" class="text-[8px] opacity-75 hover:opacity-100 cursor-pointer">▲</button>
              <button type="button" onclick="moveProgramacaoRowStep('${encKey}', 1)" title="Mover linha para baixo" class="text-[8px] opacity-75 hover:opacity-100 cursor-pointer">▼</button>
            </span>
          </div>
        </td>
        <td class="sticky-col-2 ${theme.cabedalBg} px-3 py-1.5 text-left font-black border-b border-r border-slate-400/60 dark:border-slate-700 whitespace-nowrap">${r.cabedal}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'metaApoio', true)" title="Clique para editar META APOIO"
          class="px-2 py-1.5 text-center font-excel font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${Number(r.metaApoio || 0).toLocaleString('pt-BR')}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'metaSer', true)" title="Clique para editar META SER."
          class="px-2 py-1.5 text-center font-excel font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${Number(r.metaSer || 0).toLocaleString('pt-BR')}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'metaFreq', true)" title="Clique para editar META FREQ."
          class="px-2 py-1.5 text-center font-excel font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${Number(r.metaFreq || 0).toLocaleString('pt-BR')}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'pessoas', true)" title="Clique para editar PESSOAS"
          class="px-2 py-1.5 text-center font-excel font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${fmtOne(r.pessoas)}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'freq', true)" title="Clique para editar FREQ"
          class="px-2 py-1.5 text-center font-excel font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${r.freq || 0}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'pessSer', true)" title="Clique para editar PESS. SER."
          class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${fmtOne(r.pessSer)}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'pessFreq', true)" title="Clique para editar PESS. FREQ."
          class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${fmtOne(r.pessFreq)}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'pessFuse', true)" title="Clique para editar PESS. FUSE"
          class="px-2 py-1.5 text-center font-excel border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${fmtOne(r.pessFuse)}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'familia', false)" title="Clique para editar Família"
          class="px-2.5 py-1.5 text-center font-bold border-b border-r border-slate-400/50 dark:border-slate-700 whitespace-nowrap ${editableCellClass}">${r.familia}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'fuse', false)" title="Clique para editar FUSE"
          class="px-2 py-1.5 text-center font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${r.fuse || '-'}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'freqFlag', false)" title="Clique para editar Freq."
          class="px-2 py-1.5 text-center font-bold border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${r.freqFlag || '-'}</td>
        <td onclick="startProgramacaoCellEdit(this, '${encKey}', 'linhaNova', false)" title="Clique para editar Linha Nova"
          class="px-2 py-1.5 text-center font-excel font-black border-b border-r border-slate-400/50 dark:border-slate-700 ${editableCellClass}">${r.linhaNova}</td>
        ${weekCells}
        <td class="px-3 py-1.5 text-right font-excel font-black border-b border-slate-400/60 dark:border-slate-700 bg-white/40 dark:bg-slate-950/40">${r.totalGeral.toLocaleString('pt-BR')}</td>
      </tr>
    `;
  }).join('');

  // =========================================================================
  // 4. QUADROS INFERIORES DE NIVELAMENTO COM A COLUNA "NIVELAR META / CAP." AO LADO ESQUERDO DOS RÓTULOS (Total Geral, Dias Úteis, Meta dia, etc.)
  // =========================================================================
  const fmtSaldoDias = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const saldoColorClass = (v) => v < 0
    ? 'bg-red-600 text-white font-black'
    : 'bg-blue-600 text-white font-black';

  const buildGeneralSummaryRowsHtml = () => {
    const autoControlBox = `
      <td colspan="2" rowspan="8" class="sticky-col-1 bg-slate-50 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 p-3 border-r border-b-2 border-slate-300 dark:border-slate-700 align-middle text-left shadow-xs">
        <div class="space-y-2.5">
          <div class="flex items-center space-x-1.5">
            <span class="w-2 h-2 rounded-full ${unLeveledWeeksCount > 0 ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'}"></span>
            <span class="text-[10px] font-black uppercase tracking-wider ${unLeveledWeeksCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}">
              ${unLeveledWeeksCount > 0 ? 'Precisa de Nivelamento' : 'Nivelamento Automático'}
            </span>
          </div>
          <p class="text-[10px] text-slate-600 dark:text-slate-300 leading-snug whitespace-normal bg-white dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 rounded-lg px-2 py-1.5">
            UMBRO: <strong class="text-slate-900 dark:text-white">${Math.round(getEffectiveBrandMetaDiaDisplay('UMBRO')).toLocaleString('pt-BR')}</strong> • FILA: <strong class="text-slate-900 dark:text-white">${Math.round(getEffectiveBrandMetaDiaDisplay('FILA')).toLocaleString('pt-BR')}</strong> • ASICS: <strong class="text-slate-900 dark:text-white">${Math.round(getEffectiveBrandMetaDiaDisplay('ASICS')).toLocaleString('pt-BR')}</strong> prs/d
          </p>
          <div class="flex flex-col gap-1.5">
            <button type="button" onclick="openProgLevelingDrawer()"
              class="w-full px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-wide cursor-pointer transition shadow-2xs">
              ✎ Adicionar / Sobrescrever Meta
            </button>
            <button type="button" onclick="resetProgramacaoAutoSettings()"
              class="w-full px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 font-semibold text-[9.5px] uppercase tracking-wide cursor-pointer transition">
              ↻ Restaurar Automático
            </button>
          </div>
        </div>
      </td>
    `;

    // Coluna "NIVELAR META / CAP." adicionada no lado esquerdo dos rótulos do quadro inferior (Imagem 2)
    const generalNivelarColTd = `
      <td colspan="2" rowspan="8" class="bg-slate-100/90 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 px-2.5 py-2 text-center border-l border-r border-b-2 border-slate-300 dark:border-slate-700 align-middle">
        <div class="flex flex-col items-center justify-center space-y-2">
          <div class="text-[9.5px] font-extrabold uppercase tracking-wider leading-tight text-slate-700 dark:text-slate-200">
            NIVELAR<br><span class="text-blue-600 dark:text-blue-400 font-bold text-[8.5px]">META / CAP.</span>
          </div>
          <button type="button" onclick="openProgLevelingDrawer()" title="Adicionar ou sobrescrever Meta e Capacidade"
            class="w-full px-2 py-1.5 rounded-lg ${unLeveledWeeksCount > 0 ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800' : 'bg-white hover:bg-blue-50 text-slate-700 border border-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-600'} text-[9px] font-extrabold uppercase tracking-tight cursor-pointer transition shadow-2xs">
            ${unLeveledWeeksCount > 0 ? '⚠ Nivelar' : '✎ Meta/Cap'}
          </button>
        </div>
      </td>
    `;

    const labelCell = (txt, extraCls = '', isFirst = false) => `
      ${isFirst ? autoControlBox : ''}
      <td colspan="8" class="px-2 py-1 border-b border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"></td>
      ${isFirst ? generalNivelarColTd : ''}
      <td colspan="2" class="px-3 py-1 text-left font-bold border-b border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white whitespace-nowrap ${extraCls}">${txt}</td>
    `;

    const rowTotalGeral = `
      <tr class="text-[11px] bg-slate-100 dark:bg-slate-800/90 font-black text-slate-900 dark:text-white">
        ${labelCell('Total Geral', 'font-black', true)}
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b border-r border-slate-300 dark:border-slate-700">${weekTotals[i] > 0 ? Math.round(weekTotals[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800">${Math.round(grandTotalAll).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const rowDiasUteis = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        ${labelCell('Dias Úteis')}
        ${programacaoWeeksList.map((w, i) => `<td onclick="startProgramacaoSummaryEdit(this, 'GERAL', 'diasUteis', '${w.weekKey}', ${genDiasUteisArr[i]})" title="Clique para editar Dias Úteis" class="px-2 py-1 text-center font-excel font-bold border-b border-r border-slate-200 dark:border-slate-800 cursor-pointer hover:ring-2 hover:ring-blue-500">${genDiasUteisArr[i] > 0 ? genDiasUteisArr[i] : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel font-bold border-b border-slate-200 dark:border-slate-800">${fmtOne(genTotalDias)}</td>
      </tr>
    `;

    const rowMediaSimples = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
        ${labelCell('Média Simples')}
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel font-bold border-b border-r border-slate-200 dark:border-slate-800">${genMediaSimplesArr[i] > 0 ? genMediaSimplesArr[i].toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel font-bold border-b border-slate-200 dark:border-slate-800">${genTotalMediaSimples.toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const rowMediaPonderada = `
      <tr class="text-[11px] bg-slate-200/90 dark:bg-slate-700/80 text-slate-950 dark:text-white font-extrabold">
        ${labelCell('Média Ponderada', 'bg-slate-200 dark:bg-slate-700')}
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b border-r border-slate-300 dark:border-slate-600">${genMediaPondArr[i] > 0 ? genMediaPondArr[i].toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b border-slate-300 dark:border-slate-600">${genTotalMediaPond.toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const rowMeta = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold">
        ${labelCell('Meta')}
        ${programacaoWeeksList.map((w, i) => `<td onclick="startProgramacaoSummaryEdit(this, 'GERAL', 'metaDia', '${w.weekKey}', ${genMetaArr[i]})" title="Clique para editar Meta diária" class="px-2 py-1 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 cursor-pointer hover:ring-2 hover:ring-blue-500">${genMetaArr[i] > 0 ? Math.round(genMetaArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel font-black border-b border-slate-200 dark:border-slate-800">${Math.round(genSumMeta).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const rowCapacidade = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold">
        ${labelCell('Capacidade')}
        ${programacaoWeeksList.map((w, i) => `<td onclick="startProgramacaoSummaryEdit(this, 'GERAL', 'capacidade', '${w.weekKey}', ${genCapArr[i]})" title="Clique para editar Capacidade semanal" class="px-2 py-1 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 cursor-pointer hover:ring-2 hover:ring-blue-500">${genCapArr[i] > 0 ? Math.round(genCapArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel font-black border-b border-slate-200 dark:border-slate-800">${Math.round(genSumCap).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const rowSaldoGeral = `
      <tr class="text-[11px] font-black">
        ${labelCell('Saldo Geral')}
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b border-r border-slate-400/50 ${saldoColorClass(genSaldoArr[i])}">${Math.round(genSaldoArr[i]).toLocaleString('pt-BR')}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b border-slate-400/50 ${saldoColorClass(genTotalSaldoFinal)}">${Math.round(genTotalSaldoFinal).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const rowSaldoDias = `
      <tr class="text-[11px] font-black">
        ${labelCell('Saldo Dias')}
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b-2 border-r border-slate-500 ${saldoColorClass(genSaldoDiasArr[i])}">
          <div>${fmtSaldoDias(genSaldoDiasArr[i])}</div>
          ${genUnLeveledFlags[i] ? '<div class="text-[7.5px] uppercase tracking-tighter text-amber-200">Precisa Nivelar</div>' : ''}
        </td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b-2 border-slate-500 ${saldoColorClass(genTotalSaldoDiasFinal)}">${fmtSaldoDias(genTotalSaldoDiasFinal)}</td>
      </tr>
    `;

    return rowTotalGeral + rowDiasUteis + rowMediaSimples + rowMediaPonderada + rowMeta + rowCapacidade + rowSaldoGeral + rowSaldoDias;
  };

  const buildBrandSummaryBlockHtml = (brand) => {
    const bm = brandMatrices[brand];
    const brandUnlevCount = bm.unLeveledFlags.filter(Boolean).length;
    const brandBadgeStyles = {
      UMBRO: {
        cardBg: 'bg-amber-400 text-slate-950 border-amber-500',
        subTxt: 'text-amber-950/80'
      },
      FILA: {
        cardBg: 'bg-blue-600 text-white border-blue-700',
        subTxt: 'text-blue-100'
      },
      ASICS: {
        cardBg: 'bg-lime-500 text-slate-950 border-lime-600',
        subTxt: 'text-lime-950/80'
      }
    }[brand] || { cardBg: 'bg-slate-700 text-white border-slate-600', subTxt: 'text-slate-200' };

    const spacerRow = `
      <tr class="h-2.5 bg-slate-100 dark:bg-slate-950">
        <td colspan="${14 + numWeeks + 1}" class="border-b border-slate-300 dark:border-slate-800"></td>
      </tr>
    `;

    const statusTag = brandUnlevCount > 0
      ? `<div class="mt-1.5 inline-block px-2 py-0.5 rounded bg-red-600 text-white text-[9px] font-black uppercase">⚠ ${brandUnlevCount} sem. p/ nivelar</div>`
      : `<div class="mt-1.5 inline-block px-2 py-0.5 rounded bg-black/15 text-[9px] font-extrabold uppercase">✓ Nivelado</div>`;

    // Coluna "NIVELAR META / CAP." adicionada no lado esquerdo dos rótulos de cada bloco de marca (Imagem 2)
    const brandNivelarColTd = `
      <td colspan="2" rowspan="6" class="bg-slate-100/90 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 px-2.5 py-2 text-center border-t-2 border-l border-r border-b-2 border-slate-300 dark:border-slate-700 align-middle">
        <div class="flex flex-col items-center justify-center space-y-1.5">
          <div class="text-[9px] font-extrabold uppercase tracking-wider leading-tight text-slate-700 dark:text-slate-200">
            NIVELAR<br><span class="text-blue-600 dark:text-blue-400 font-bold text-[8px]">META / CAP.</span>
          </div>
          <button type="button" onclick="openProgLevelingDrawer()" title="Ajustar Meta dia e Capacidade de ${brand}"
            class="w-full px-2 py-1 rounded-lg ${brandUnlevCount > 0 ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800' : 'bg-white hover:bg-blue-50 text-slate-700 border border-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-600'} text-[8.5px] font-extrabold uppercase tracking-tight cursor-pointer transition shadow-2xs">
            ${brandUnlevCount > 0 ? '⚠ Nivelar' : '✎ Meta/Cap'}
          </button>
        </div>
      </td>
    `;

    const brandStickyTd = `
      <td colspan="2" rowspan="6" class="sticky-col-1 ${brandBadgeStyles.cardBg} px-3 py-2 text-center border-r border-b-2 align-middle shadow-sm">
        <div class="font-black text-base tracking-wider">${brand}</div>
        <div class="text-[10px] font-bold ${brandBadgeStyles.subTxt} mt-0.5 font-excel">
          Meta Dia: ${Math.round(getEffectiveBrandMetaDiaDisplay(brand)).toLocaleString('pt-BR')} prs/d
        </div>
        ${statusTag}
      </td>
      <td colspan="8" rowspan="6" class="bg-slate-50/40 dark:bg-slate-950/30 border-b-2 border-slate-400 dark:border-slate-700"></td>
      ${brandNivelarColTd}
    `;

    const r1 = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold">
        ${brandStickyTd}
        <td colspan="2" class="px-3 py-1 text-left border-t-2 border-b border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 whitespace-nowrap">Meta dia</td>
        ${programacaoWeeksList.map((w, i) => `<td onclick="startProgramacaoSummaryEdit(this, '${brand}', 'metaDia', '${w.weekKey}', ${bm.metaDiaArr[i]})" title="Clique para editar Meta dia (${brand})" class="px-2 py-1 text-center font-excel border-t-2 border-b border-r border-slate-200 dark:border-slate-800 cursor-pointer hover:ring-2 hover:ring-blue-500">${Math.round(bm.metaDiaArr[i]).toLocaleString('pt-BR')}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel font-black border-t-2 border-b border-slate-300 dark:border-slate-700">${Math.round(bm.sumMetaDia).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const r2 = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold">
        <td colspan="2" class="px-3 py-1 text-left border-b border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 whitespace-nowrap">Capacidade</td>
        ${programacaoWeeksList.map((w, i) => `<td onclick="startProgramacaoSummaryEdit(this, '${brand}', 'capacidade', '${w.weekKey}', ${bm.capArr[i]})" title="Clique para editar Capacidade (${brand})" class="px-2 py-1 text-center font-excel border-b border-r border-slate-200 dark:border-slate-800 cursor-pointer hover:ring-2 hover:ring-blue-500">${bm.capArr[i] > 0 ? Math.round(bm.capArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel font-black border-b border-slate-300 dark:border-slate-700">${Math.round(bm.sumCap).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const r3 = `
      <tr class="text-[11px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold">
        <td colspan="2" class="px-3 py-1 text-left border-b border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 whitespace-nowrap">Saldo Programado</td>
        ${programacaoWeeksList.map((w, i) => {
          const isOverCap = bm.progArr[i] > bm.capArr[i] && bm.progArr[i] > 0;
          return `<td class="px-2 py-1 text-center font-excel border-b border-r ${isOverCap ? 'bg-red-600 text-white font-black border-red-800' : 'border-slate-200 dark:border-slate-800'}" title="${isOverCap ? 'Programado maior que a Capacidade — Precisa nivelar' : ''}">
            ${bm.progArr[i] > 0 ? Math.round(bm.progArr[i]).toLocaleString('pt-BR') : ''}
          </td>`;
        }).join('')}
        <td class="px-3 py-1 text-right font-excel font-black border-b border-slate-300 dark:border-slate-700">${Math.round(bm.sumProg).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const r4 = `
      <tr class="text-[11px] bg-slate-200/90 dark:bg-slate-700/80 text-slate-950 dark:text-white font-extrabold">
        <td colspan="2" class="px-3 py-1 text-left border-b border-r border-slate-300 dark:border-slate-600 bg-slate-200 dark:bg-slate-700 whitespace-nowrap">Média Ponderada</td>
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b border-r border-slate-300 dark:border-slate-600">${bm.mediaPondArr[i] > 0 ? Math.round(bm.mediaPondArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b border-slate-300 dark:border-slate-600">${Math.round(bm.totalMediaPond).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const r5 = `
      <tr class="text-[11px] font-black">
        <td colspan="2" class="px-3 py-1 text-left border-b border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white whitespace-nowrap">Saldo</td>
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b border-r border-slate-400/50 ${saldoColorClass(bm.saldoArr[i])}">${Math.round(bm.saldoArr[i]).toLocaleString('pt-BR')}</td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b border-slate-400/50 ${saldoColorClass(bm.totalSaldoFinal)}">${Math.round(bm.totalSaldoFinal).toLocaleString('pt-BR')}</td>
      </tr>
    `;

    const r6 = `
      <tr class="text-[11px] font-black">
        <td colspan="2" class="px-3 py-1 text-left border-b-2 border-r border-slate-500 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white whitespace-nowrap">Saldo Dias</td>
        ${programacaoWeeksList.map((w, i) => `<td class="px-2 py-1 text-center font-excel border-b-2 border-r border-slate-500 ${saldoColorClass(bm.saldoDiasArr[i])}">
          <div>${bm.diasUteisArr[i] > 0 ? fmtSaldoDias(bm.saldoDiasArr[i]) : ''}</div>
          ${bm.unLeveledFlags[i] ? '<div class="text-[7.5px] uppercase tracking-tighter text-amber-200">Precisa Nivelar</div>' : ''}
        </td>`).join('')}
        <td class="px-3 py-1 text-right font-excel border-b-2 border-slate-500 ${saldoColorClass(bm.totalSaldoDiasFinal)}">${fmtSaldoDias(bm.totalSaldoDiasFinal)}</td>
      </tr>
    `;

    return spacerRow + r1 + r2 + r3 + r4 + r5 + r6;
  };

  const brandsToShow = (programacaoBrandFilter && programacaoBrandFilter !== 'TODAS')
    ? [programacaoBrandFilter]
    : ['UMBRO', 'FILA', 'ASICS'];

  const summaryBlocksHtml =
    buildGeneralSummaryRowsHtml() +
    brandsToShow.map(b => buildBrandSummaryBlockHtml(b)).join('');

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      <div class="desktop-matrix-wrapper" style="height: calc(100vh - 76px); max-height: calc(100vh - 76px);">
        <table class="desktop-matrix-table">
          <thead>${thRow1}${thRow2}</thead>
          <tbody>
            ${tbody}
            ${summaryBlocksHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  initResizableColumns();

  const newWrapper = container.querySelector('.desktop-matrix-wrapper');
  if (newWrapper && (savedScrollTop > 0 || savedScrollLeft > 0)) {
    newWrapper.scrollTop = savedScrollTop;
    newWrapper.scrollLeft = savedScrollLeft;
  }
}
