/**
 * Geração de Relatórios Consolidados (Impressão e Excel) com Seletor de Aba
 */

let pendingExportMode = 'print';
let selectedExportTab = 'planoCorte';

const EXPORT_TAB_OPTIONS = [
  { id: 'planoCorte', label: 'Plano de Corte', desc: 'Matriz completa de ordens, apoio e follow' },
  { id: 'corte', label: 'Visão Corte', desc: 'Balanço diário de corte automático e ponte' },
  { id: 'serigrafia', label: 'Visão Serigrafia', desc: 'Programação das linhas de serigrafia' },
  { id: 'apoio', label: 'Visão Apoio', desc: 'Sequenciamento diário das linhas de apoio' },
  { id: 'retorno', label: 'Retorno', desc: 'Retorno do alinhamento (ENF e SERIG)' },
  { id: 'entregaMes', label: 'Entrega do Mês', desc: 'Consolidado mensal por status, marca e embarque' },
  { id: 'programacao', label: 'Visão Heijunka', desc: 'Grade consolidada por marca, cabedal, tempos, semanas e nivelamento' }
];

function openExportTabModal(mode = 'print') {
  pendingExportMode = mode;
  selectedExportTab = currentTab || 'planoCorte';

  const modal = document.getElementById('exportTabSelectModal');
  const titleEl = document.getElementById('exportModalTitle');
  const iconBox = document.getElementById('exportModalIconBox');
  const confirmBtn = document.getElementById('exportModalConfirmBtn');
  const listEl = document.getElementById('exportTabOptionsList');

  if (!modal || !listEl) return;

  if (mode === 'excel') {
    if (titleEl) titleEl.textContent = 'Exportar para Excel';
    if (iconBox) {
      iconBox.className = 'w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 flex items-center justify-center';
      iconBox.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>`;
    }
    if (confirmBtn) {
      confirmBtn.textContent = 'Baixar Excel (.xls)';
      confirmBtn.className = 'px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs';
    }
  } else {
    if (titleEl) titleEl.textContent = 'Imprimir Mapa';
    if (iconBox) {
      iconBox.className = 'w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400 flex items-center justify-center';
      iconBox.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>`;
    }
    if (confirmBtn) {
      confirmBtn.textContent = 'Imprimir Agora';
      confirmBtn.className = 'px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer shadow-xs';
    }
  }

  listEl.innerHTML = EXPORT_TAB_OPTIONS.map(opt => {
    const isChecked = (opt.id === selectedExportTab);
    const activeBorder = isChecked
      ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30'
      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60';
    const currentBadge = (opt.id === currentTab)
      ? `<span class="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/70 dark:text-blue-300 text-[9px] font-extrabold">Aba atual</span>`
      : '';

    return `
      <label onclick="selectExportTabOption('${opt.id}')"
        class="flex items-start space-x-2.5 p-2.5 rounded-xl border ${activeBorder} cursor-pointer transition select-none">
        <input type="radio" name="exportTabRadio" value="${opt.id}" ${isChecked ? 'checked' : ''}
          class="mt-0.5 w-3.5 h-3.5 accent-blue-600 cursor-pointer flex-shrink-0">
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-1">
            <span class="font-extrabold text-slate-900 dark:text-white text-xs">${opt.label}</span>
            ${currentBadge}
          </div>
          <span class="text-[10.5px] text-slate-500 dark:text-slate-400 block truncate mt-0.5">${opt.desc}</span>
        </div>
      </label>
    `;
  }).join('');

  modal.classList.remove('hidden');
}

function selectExportTabOption(tabId) {
  selectedExportTab = tabId;
  openExportTabModal(pendingExportMode);
}

function closeExportTabModal() {
  const modal = document.getElementById('exportTabSelectModal');
  if (modal) modal.classList.add('hidden');
}

function confirmExportTabSelection() {
  const chosenTab = selectedExportTab || currentTab;
  const mode = pendingExportMode;
  closeExportTabModal();

  // Garante que os dados da aba escolhida estejam processados mesmo sem ter aberto a aba antes
  if (typeof rebuildTabData === 'function') {
    rebuildTabData(chosenTab);
  }

  if (mode === 'excel') {
    exportToExcelStyled(chosenTab);
  } else {
    handlePrintDocument(chosenTab);
  }
}

function buildConsolidatedTableHtml(targetTab = currentTab) {
  const isCorte = (targetTab === 'corte');
  const isSerig = (targetTab === 'serigrafia');
  const isRetorno = (targetTab === 'retorno');


  if (targetTab === 'programacao') {
    const lv = computeProgramacaoLevelingData();
    const numWeeks = lv.numWeeks;
    const fmtSaldoD = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const saldoStyle = (v) => v < 0
      ? 'background-color:#dc2626 !important; color:#ffffff !important; font-weight:bold !important;'
      : 'background-color:#2563eb !important; color:#ffffff !important; font-weight:bold !important;';

    const bodyRows = dataProgramacao.map(r => {
      const wCells = programacaoWeeksList.map((w) => {
        const val = r.weeks[w.weekKey] || 0;
        return `<td>${val > 0 ? val.toLocaleString('pt-BR') : ''}</td>`;
      }).join('');

      return `
        <tr>
          <td style="font-weight:bold;">${r.marca}</td>
          <td style="text-align:left; font-weight:bold;">${r.cabedal}</td>
          <td>${r.metaApoio}</td>
          <td>${r.metaSer}</td>
          <td>${r.metaFreq}</td>
          <td>${r.pessoas}</td>
          <td>${r.freq}</td>
          <td>${r.pessSer}</td>
          <td>${r.pessFreq}</td>
          <td>${r.pessFuse}</td>
          <td>${r.familia}</td>
          <td>${r.fuse}</td>
          <td>${r.freqFlag}</td>
          <td style="font-weight:bold;">${r.linhaNova}</td>
          ${wCells}
          <td style="font-weight:bold;">${r.totalGeral.toLocaleString('pt-BR')}</td>
        </tr>
      `;
    }).join('');

    // Quadro Consolidado Geral (8 linhas alinhadas às colunas semanais)
    const genPrefix = (label, extraStyle = '') =>
      `<td colspan="12" style="border:none; background:#fff;"></td><td colspan="2" style="text-align:left; font-weight:bold; background:#f1f5f9; ${extraStyle}">${label}</td>`;

    const genRowsHtml = `
      <tr class="subtotal">
        ${genPrefix('Total Geral')}
        ${programacaoWeeksList.map((_, i) => `<td>${lv.weekTotals[i] > 0 ? Math.round(lv.weekTotals[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td>${Math.round(lv.grandTotalAll).toLocaleString('pt-BR')}</td>
      </tr>
      <tr>
        ${genPrefix('Dias Úteis')}
        ${programacaoWeeksList.map((_, i) => `<td>${lv.genDiasUteisArr[i] > 0 ? lv.genDiasUteisArr[i] : ''}</td>`).join('')}
        <td style="font-weight:bold;">${lv.genTotalDias.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
      </tr>
      <tr>
        ${genPrefix('Média Simples')}
        ${programacaoWeeksList.map((_, i) => `<td>${lv.genMediaSimplesArr[i] > 0 ? lv.genMediaSimplesArr[i].toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td style="font-weight:bold;">${lv.genTotalMediaSimples.toLocaleString('pt-BR')}</td>
      </tr>
      <tr class="subtotal">
        ${genPrefix('Média Ponderada')}
        ${programacaoWeeksList.map((_, i) => `<td>${lv.genMediaPondArr[i] > 0 ? lv.genMediaPondArr[i].toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td>${lv.genTotalMediaPond.toLocaleString('pt-BR')}</td>
      </tr>
      <tr>
        ${genPrefix('Meta')}
        ${programacaoWeeksList.map((_, i) => `<td style="font-weight:bold;">${lv.genMetaArr[i] > 0 ? Math.round(lv.genMetaArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td style="font-weight:bold;">${Math.round(lv.genSumMeta).toLocaleString('pt-BR')}</td>
      </tr>
      <tr>
        ${genPrefix('Capacidade')}
        ${programacaoWeeksList.map((_, i) => `<td>${lv.genCapArr[i] > 0 ? Math.round(lv.genCapArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
        <td style="font-weight:bold;">${Math.round(lv.genSumCap).toLocaleString('pt-BR')}</td>
      </tr>
      <tr>
        ${genPrefix('Saldo Geral')}
        ${programacaoWeeksList.map((_, i) => `<td style="${saldoStyle(lv.genSaldoArr[i])}">${Math.round(lv.genSaldoArr[i]).toLocaleString('pt-BR')}</td>`).join('')}
        <td style="${saldoStyle(lv.genTotalSaldoFinal)}">${Math.round(lv.genTotalSaldoFinal).toLocaleString('pt-BR')}</td>
      </tr>
      <tr>
        ${genPrefix('Saldo Dias')}
        ${programacaoWeeksList.map((_, i) => `<td style="${saldoStyle(lv.genSaldoDiasArr[i])}">${fmtSaldoD(lv.genSaldoDiasArr[i])}${lv.genUnLeveledFlags[i] ? ' (NIVELAR)' : ''}</td>`).join('')}
        <td style="${saldoStyle(lv.genTotalSaldoDiasFinal)}">${fmtSaldoD(lv.genTotalSaldoDiasFinal)}</td>
      </tr>
    `;

    // Quadros de Nivelamento por Marca (UMBRO, FILA, ASICS)
    const brandHeaderColors = {
      UMBRO: 'background-color:#fbbf24 !important; color:#0f172a !important;',
      FILA:  'background-color:#2563eb !important; color:#ffffff !important;',
      ASICS: 'background-color:#84cc16 !important; color:#0f172a !important;'
    };

    const brandBlocksHtml = lv.brandsToShow.map(brand => {
      const bm = lv.brandMatrices[brand];
      const bColor = brandHeaderColors[brand] || 'background-color:#475569 !important; color:#fff !important;';
      const spacer = `<tr><td colspan="${14 + numWeeks + 1}" style="height:6px; border:none; background:#fff;"></td></tr>`;
      const bPrefix = (label, isFirst = false) => isFirst
        ? `<td colspan="2" rowspan="6" style="${bColor} font-weight:900; font-size:9px; text-align:center; vertical-align:middle;">${brand}</td><td colspan="10" rowspan="6" style="border:none; background:#fff;"></td><td colspan="2" style="text-align:left; font-weight:bold; background:#f1f5f9;">${label}</td>`
        : `<td colspan="2" style="text-align:left; font-weight:bold; background:#f1f5f9;">${label}</td>`;

      return spacer + `
        <tr>
          ${bPrefix('Meta dia', true)}
          ${programacaoWeeksList.map((_, i) => `<td style="font-weight:bold;">${Math.round(bm.metaDiaArr[i]).toLocaleString('pt-BR')}</td>`).join('')}
          <td style="font-weight:bold;">${Math.round(bm.sumMetaDia).toLocaleString('pt-BR')}</td>
        </tr>
        <tr>
          ${bPrefix('Capacidade')}
          ${programacaoWeeksList.map((_, i) => `<td>${bm.capArr[i] > 0 ? Math.round(bm.capArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
          <td style="font-weight:bold;">${Math.round(bm.sumCap).toLocaleString('pt-BR')}</td>
        </tr>
        <tr>
          ${bPrefix('Saldo Programado')}
          ${programacaoWeeksList.map((_, i) => {
            const over = bm.progArr[i] > bm.capArr[i] && bm.progArr[i] > 0;
            const st = over ? 'background-color:#dc2626 !important; color:#ffffff !important; font-weight:bold !important;' : 'font-weight:bold;';
            return `<td style="${st}">${bm.progArr[i] > 0 ? Math.round(bm.progArr[i]).toLocaleString('pt-BR') : ''}</td>`;
          }).join('')}
          <td style="font-weight:bold;">${Math.round(bm.sumProg).toLocaleString('pt-BR')}</td>
        </tr>
        <tr class="subtotal">
          ${bPrefix('Média Ponderada')}
          ${programacaoWeeksList.map((_, i) => `<td>${bm.mediaPondArr[i] > 0 ? Math.round(bm.mediaPondArr[i]).toLocaleString('pt-BR') : ''}</td>`).join('')}
          <td>${Math.round(bm.totalMediaPond).toLocaleString('pt-BR')}</td>
        </tr>
        <tr>
          ${bPrefix('Saldo')}
          ${programacaoWeeksList.map((_, i) => `<td style="${saldoStyle(bm.saldoArr[i])}">${Math.round(bm.saldoArr[i]).toLocaleString('pt-BR')}</td>`).join('')}
          <td style="${saldoStyle(bm.totalSaldoFinal)}">${Math.round(bm.totalSaldoFinal).toLocaleString('pt-BR')}</td>
        </tr>
        <tr>
          ${bPrefix('Saldo Dias')}
          ${programacaoWeeksList.map((_, i) => `<td style="${saldoStyle(bm.saldoDiasArr[i])}">${bm.diasUteisArr[i] > 0 ? fmtSaldoD(bm.saldoDiasArr[i]) : ''}${bm.unLeveledFlags[i] ? ' (NIVELAR)' : ''}</td>`).join('')}
          <td style="${saldoStyle(bm.totalSaldoDiasFinal)}">${fmtSaldoD(bm.totalSaldoDiasFinal)}</td>
        </tr>
      `;
    }).join('');

    const subModeTitles = {
      apoio:      'APOIO (QTD._APOIO)',
      serigrafia: 'SERIGRAFIA (SERIG_SALDO)',
      costura:    'COSTURA (PROD_COSTURA)',
      montagem:   'MONTAGEM (PROD._MONTA.)'
    };
    const subModeTitle = subModeTitles[programacaoSubTab] || 'APOIO (QTD._APOIO)';

    return `
      <h3 style="margin: 0 0 4px 0; font-size: 9px; text-transform: uppercase;">MODO: ${subModeTitle} • MARCA: ${programacaoBrandFilter}</h3>
      <table>
        <thead>
          <tr>
            <th>MARCA</th>
            <th style="text-align:left;">CABEDAL</th>
            <th>META APOIO</th>
            <th>META SER.</th>
            <th>META FREQ.</th>
            <th>PESSOAS</th>
            <th>FREQ</th>
            <th>PESS. SER.</th>
            <th>PESS. FREQ.</th>
            <th>PESS. FUSE</th>
            <th>FAMÍLIA</th>
            <th>FUSE</th>
            <th>FREQ.</th>
            <th>LINHA NOVA</th>
            ${programacaoWeeksList.map(w => `<th>${w.monthName.slice(0,3)} - S${w.weekLabel}</th>`).join('')}
            <th>GERAL</th>
          </tr>
        </thead>
        <tbody>
          ${bodyRows}
          ${genRowsHtml}
          ${brandBlocksHtml}
        </tbody>
      </table>
    `;
  }

  if (targetTab === 'entregaMes') {
    const monthsMap = new Map();
    dataEntregaMes.forEach(r => {
      if (!monthsMap.has(r.monthSortKey)) {
        monthsMap.set(r.monthSortKey, { title: r.monthTitle, rows: [] });
      }
      monthsMap.get(r.monthSortKey).rows.push(r);
    });

    const sortedMonthKeys = Array.from(monthsMap.keys()).sort();
    if (sortedMonthKeys.length === 0) {
      return `<table><tbody><tr><td>Nenhum registro encontrado para Entrega do Mês.</td></tr></tbody></table>`;
    }

    return sortedMonthKeys.map(mKey => {
      const group = monthsMap.get(mKey);
      const rows = [...group.rows].sort((a, b) => {
        if (a.dateNum !== b.dateNum) return a.dateNum - b.dateNum;
        return String(a.ordem).localeCompare(String(b.ordem), undefined, { numeric: true });
      });

      let monthTotal = 0;
      const bodyRows = rows.map(r => {
        monthTotal += r.qtd;
        const isFalta = r.abastecido.includes('FALTA CORTAR');
        const rowStyle = isFalta ? ' style="color:#dc2626; font-weight:bold;"' : '';
        return `
          <tr>
            <td>${formatEmbarqueCurto(r.dtEmbarque)}</td>
            <td style="font-weight:bold;">${r.marca}</td>
            <td>${r.semana}</td>
            <td style="font-weight:bold;">${r.lote}</td>
            <td style="font-weight:bold;">${r.ordem}</td>
            <td style="text-align:left; font-weight:bold;">${r.nomeProduto}</td>
            <td style="text-align:left;">${r.modelo}</td>
            <td style="text-align:left;"${rowStyle}>${r.abastecido}</td>
            <td style="text-align:left;">${r.retornoMp}</td>
            <td style="text-align:right; font-weight:bold;"${rowStyle}>${r.qtd}</td>
          </tr>
        `;
      }).join('');

      return `
        <h3 style="margin: 10px 0 4px 0; font-size: 11px; text-transform: uppercase;">${group.title} - TOTAL DE ${monthTotal.toLocaleString('pt-BR')} PARES</h3>
        <table style="margin-bottom: 14px;">
          <thead>
            <tr>
              <th>DT_EMBARQUE</th>
              <th>MARCA</th>
              <th>SEMANA</th>
              <th>LOTE (COR DO TALÃO)</th>
              <th>ORDEM</th>
              <th style="text-align:left;">NOME PRODUTO</th>
              <th style="text-align:left;">MODELO</th>
              <th style="text-align:left;">ABASTECIDO</th>
              <th style="text-align:left;">RETORNO DE FATURAMENTO MP / DATA DE CHEGADA MP</th>
              <th style="text-align:right;">QTD.</th>
            </tr>
          </thead>
          <tbody>
            ${bodyRows}
            <tr class="grandtotal">
              <td colspan="9" style="text-align:left;">TOTAL GERAL (${group.title})</td>
              <td style="text-align:right;">${monthTotal}</td>
            </tr>
          </tbody>
        </table>
      `;
    }).join('');
  }

  if (targetTab === 'planoCorte') {
    const groupsMap = new Map();
    dataPlanoCorte.forEach(r => {
      if (!groupsMap.has(r.apoio)) groupsMap.set(r.apoio, []);
      groupsMap.get(r.apoio).push(r);
    });
    const sortedKeys = Array.from(groupsMap.keys()).sort(compareApoioKeys);

    let bodyRows = "";
    let grandTotal = 0;

    sortedKeys.forEach(apoioKey => {
      const rows = groupsMap.get(apoioKey);
      let groupTotal = 0;

      rows.forEach(r => {
        groupTotal += r.qtdProgramada;
        grandTotal += r.qtdProgramada;
        bodyRows += `
          <tr>
            <td style="text-align:left;">${r.apoio}</td>
            <td style="text-align:left; font-weight:bold;">${r.modelo}</td>
            <td>${r.pessApoio || ''}</td>
            <td>${r.freq || ''}</td>
            <td>${r.supermercado > 0 ? r.supermercado : ''}</td>
            <td>${r.giroApoio > 0 ? r.giroApoio : ''}</td>
            <td>${r.serigrafia || ''}</td>
            <td>${r.serigGiro > 0 ? r.serigGiro : ''}</td>
            <td>${r.costura || ''}</td>
            <td>${r.kanbanCost > 0 ? r.kanbanCost : ''}</td>
            <td>${r.maqProg || ''}</td>
            <td>${r.montagem || ''}</td>
            <td>${r.sola || ''}</td>
            <td style="text-align:left;">${r.familia || ''}</td>
            <td>${r.semanaOriginal}</td>
            <td>${formatEmbarqueCurto(r.dtEmbarque)}</td>
            <td style="background:#dc2626; color:#fff; font-weight:bold;">${r.semanaProducao}</td>
            <td style="text-align:left; font-weight:bold;">${r.nomeProduto}</td>
            <td style="font-weight:bold;">${r.lote}</td>
            <td style="font-weight:bold;">${r.ordem}</td>
            <td style="font-weight:bold;">${r.qtdProgramada}</td>
            <td style="text-align:left; font-weight:bold;">${r.abastecido}</td>
            <td>${r.dataOriginal || ''}</td>
            <td>${r.followM2 !== '---' ? r.followM2 : ''}</td>
            <td>${r.followPar !== '---' ? r.followPar : ''}</td>
            <td>${r.followUnd !== '---' ? r.followUnd : ''}</td>
            <td>${r.followTecelagem !== '---' ? r.followTecelagem : ''}</td>
            <td>${r.sola || ''}</td>
          </tr>
        `;
      });

      bodyRows += `
        <tr class="subtotal">
          <td colspan="20" style="text-align:left;"><strong>Subtotal ${apoioKey} (${rows.length} OPs)</strong></td>
          <td><strong>${groupTotal}</strong></td>
          <td colspan="7"></td>
        </tr>
      `;
    });

    return `
      <table>
        <thead>
          <tr>
            <th style="text-align:left;">APOIO</th>
            <th style="text-align:left;">MODELO</th>
            <th>P.APOIO</th>
            <th>FREQ</th>
            <th>SUP.</th>
            <th>GIRO AP.</th>
            <th>SERIG.</th>
            <th>GIRO SER.</th>
            <th>COSTURA</th>
            <th>K.COST</th>
            <th>MÁQ.</th>
            <th>MONT.</th>
            <th>SOLADO</th>
            <th style="text-align:left;">FAMÍLIA</th>
            <th>SEMANA ORIGINAL</th>
            <th>DT_EMBARQUE</th>
            <th>SEMANA PRODUÇÃO</th>
            <th style="text-align:left;">NOME PRODUTO</th>
            <th>LOTE (COR DO TALÃO)</th>
            <th>ORDEM</th>
            <th>QTD_PROGRAMADA</th>
            <th style="text-align:left;">ABASTECIDO</th>
            <th>ENTRADA / APOIO</th>
            <th>FOLLOW M2</th>
            <th>FOLLOW PAR</th>
            <th>FOLLOW UND</th>
            <th>FOLLOW TECELAGEM</th>
            <th>SOLADO</th>
          </tr>
        </thead>
        <tbody>
          ${bodyRows}
          <tr class="grandtotal">
            <td colspan="20" style="text-align:left;">TOTAL GERAL (${dataPlanoCorte.length} OPs)</td>
            <td>${grandTotal}</td>
            <td colspan="7"></td>
          </tr>
        </tbody>
      </table>
    `;
  }

  if (isCorte) {
    const printDatesList = tabDateFilters.corte.sortedDates;
    const todayNumPrint = parseDateToNumber(getTodayFormatted());
    const diasUteisFuturosPrint = printDatesList.filter(dk => parseDateToNumber(dk) >= todayNumPrint).length;
    const diasUteisCorteExport = diasUteisFuturosPrint > 0 ? diasUteisFuturosPrint : printDatesList.length;

    const groupsMap = new Map();
    dataCorte.forEach(r => {
      if (r.totalVolume <= 0) return;
      if (!groupsMap.has(r.apoio)) groupsMap.set(r.apoio, []);
      groupsMap.get(r.apoio).push(r);
    });
    const sortedApoioKeys = Array.from(groupsMap.keys()).sort(compareApoioKeys);

    let headerRow1 = '<tr><th rowspan="2" style="text-align:left;">LINHA APOIO</th><th rowspan="2">LINHA SERIG</th><th rowspan="2" style="text-align:left;">Modelo</th><th colspan="2">MÉDIA (DIAS)</th>';
    let headerRow2 = '<tr><th>CORTE AUTO</th><th>CORTE MANUAL</th>';

    printDatesList.forEach(d => {
      headerRow1 += `<th colspan="2">${d}</th>`;
      headerRow2 += `<th>AUTO</th><th>MANUAL</th>`;
    });
    headerRow1 += '<th colspan="2">Total geral</th></tr>';
    headerRow2 += '<th>AUTO</th><th>MANUAL</th></tr>';

    let bodyRows = "";
    const grandAutoDates = new Int32Array(printDatesList.length);
    const grandManualDates = new Int32Array(printDatesList.length);
    let grandAutoAll = 0;
    let grandManualAll = 0;

    sortedApoioKeys.forEach(apoioKey => {
      const rows = groupsMap.get(apoioKey);
      const groupAutoDates = new Int32Array(printDatesList.length);
      const groupManualDates = new Int32Array(printDatesList.length);
      let groupAutoSum = 0;
      let groupManualSum = 0;

      rows.forEach(r => {
        let rowAutoSum = 0;
        let rowManualSum = 0;
        let cellsHtml = "";

        printDatesList.forEach((dk, i) => {
          const v = r.dates[dk] || { auto: 0, manual: 0 };
          rowAutoSum += v.auto;
          rowManualSum += v.manual;
          groupAutoDates[i] += v.auto;
          groupManualDates[i] += v.manual;
          grandAutoDates[i] += v.auto;
          grandManualDates[i] += v.manual;
          cellsHtml += `<td>${v.auto > 0 ? v.auto : ''}</td><td>${v.manual > 0 ? v.manual : ''}</td>`;
        });

        groupAutoSum += rowAutoSum;
        groupManualSum += rowManualSum;
        grandAutoAll += rowAutoSum;
        grandManualAll += rowManualSum;

        const avgAuto = diasUteisCorteExport > 0 ? Math.round(rowAutoSum / diasUteisCorteExport) : 0;
        const avgManual = diasUteisCorteExport > 0 ? Math.round(rowManualSum / diasUteisCorteExport) : 0;

        bodyRows += `
          <tr>
            <td style="text-align:left;">${apoioKey}</td>
            <td>${r.serig}</td>
            <td style="text-align:left; font-weight:bold;">${r.modelo}</td>
            <td>${avgAuto > 0 ? avgAuto : ''}</td>
            <td>${avgManual > 0 ? avgManual : ''}</td>
            ${cellsHtml}
            <td><strong>${rowAutoSum > 0 ? rowAutoSum : ''}</strong></td>
            <td><strong>${rowManualSum > 0 ? rowManualSum : ''}</strong></td>
          </tr>
        `;
      });

      let subCells = "";
      printDatesList.forEach((_, i) => {
        subCells += `<td>${groupAutoDates[i] > 0 ? groupAutoDates[i] : ''}</td><td>${groupManualDates[i] > 0 ? groupManualDates[i] : ''}</td>`;
      });

      const groupAvgAuto = diasUteisCorteExport > 0 ? Math.round(groupAutoSum / diasUteisCorteExport) : 0;
      const groupAvgManual = diasUteisCorteExport > 0 ? Math.round(groupManualSum / diasUteisCorteExport) : 0;

      bodyRows += `
        <tr class="subtotal">
          <td colspan="3" style="text-align:left;"><strong>${apoioKey} Total</strong></td>
          <td>${groupAvgAuto > 0 ? groupAvgAuto : ''}</td>
          <td>${groupAvgManual > 0 ? groupAvgManual : ''}</td>
          ${subCells}
          <td>${groupAutoSum > 0 ? groupAutoSum : ''}</td>
          <td>${groupManualSum > 0 ? groupManualSum : ''}</td>
        </tr>
      `;
    });

    let grandCells = "";
    printDatesList.forEach((_, i) => {
      grandCells += `<td>${grandAutoDates[i] > 0 ? grandAutoDates[i] : ''}</td><td>${grandManualDates[i] > 0 ? grandManualDates[i] : ''}</td>`;
    });

    const gAvgAuto = diasUteisCorteExport > 0 ? Math.round(grandAutoAll / diasUteisCorteExport) : 0;
    const gAvgManual = diasUteisCorteExport > 0 ? Math.round(grandManualAll / diasUteisCorteExport) : 0;

    return `
      <table>
        <thead>${headerRow1}${headerRow2}</thead>
        <tbody>
          ${bodyRows}
          <tr class="grandtotal">
            <td colspan="3" style="text-align:left;">TOTAL GERAL</td>
            <td>${gAvgAuto > 0 ? gAvgAuto : ''}</td>
            <td>${gAvgManual > 0 ? gAvgManual : ''}</td>
            ${grandCells}
            <td>${grandAutoAll}</td>
            <td>${grandManualAll}</td>
          </tr>
        </tbody>
      </table>
    `;
  } else {
    let firstColHeader = "APOIO";
    let dataset = dataApoio;
    let printDatesList = tabDateFilters.apoio.sortedDates;

    if (isSerig) {
      firstColHeader = "SERIGRAFIA";
      dataset = dataSerigrafia;
      printDatesList = tabDateFilters.serigrafia.sortedDates;
    } else if (isRetorno) {
      firstColHeader = "APOIO";
      dataset = dataRetorno;
      printDatesList = tabDateFilters.retorno.sortedDates;
    }

    const groupsMap = new Map();
    dataset.forEach(r => {
      if (r.totalVolume <= 0) return;
      const gKey = isSerig ? r.serigrafia : r.apoio;
      if (!groupsMap.has(gKey)) groupsMap.set(gKey, []);
      groupsMap.get(gKey).push(r);
    });
    const sortedGroupKeys = Array.from(groupsMap.keys()).sort(compareApoioKeys);

    const todayNumExp = parseDateToNumber(getTodayFormatted());
    const futureFlagsExp = printDatesList.map(dk => parseDateToNumber(dk) >= todayNumExp);
    const diasFuturosExp = futureFlagsExp.filter(Boolean).length;
    const divisorDiasExp = diasFuturosExp > 0 ? diasFuturosExp : printDatesList.length;

    let headersHtml = `
      <tr>
        <th style="text-align:left;">${firstColHeader}</th>
        <th style="text-align:left;">MODELO</th>
        <th>PESS. APOIO</th>
        <th>FREQ</th>
        <th>SERIGRAFIA</th>
        <th>PINTORES</th>
        <th>COSTURA</th>
        <th>PESS_COS.</th>
        <th>Máq. Prog</th>
        <th>MONTAGEM</th>
        <th>PESS_MONT.</th>
        <th>SOLA</th>
        <th style="text-align:left;">FAMÍLIA</th>
        ${printDatesList.map(d => `<th>${d}</th>`).join('')}
        <th>Total geral</th>
        <th>Média Diária</th>
        <th>Média c/ Atraso</th>
      </tr>
    `;

    let bodyRows = "";
    let grandTotal = 0;
    let grandTotalPrazo = 0;
    const grandDateSums = new Int32Array(printDatesList.length);

    sortedGroupKeys.forEach(gKey => {
      const rows = groupsMap.get(gKey);
      const groupDateSums = new Int32Array(printDatesList.length);
      let groupTotal = 0;
      let groupTotalPrazo = 0;

      rows.forEach(r => {
        let rowSum = 0;
        let rowPrazoSum = 0;
        let dateCells = printDatesList.map((dk, i) => {
          const val = r.dates[dk] || 0;
          if (val > 0) {
            rowSum += val;
            if (futureFlagsExp[i]) rowPrazoSum += val;
            groupDateSums[i] += val;
            grandDateSums[i] += val;

            const solaDia = getSolaStatusForDate(r, dk);
            let cellClass = '';
            if (solaDia === 'ok') cellClass = ' class="sola-ok"';
            else if (solaDia === 'flc') cellClass = ' class="sola-flc"';

            return `<td${cellClass}>${val}</td>`;
          }
          return `<td></td>`;
        }).join('');

        groupTotal += rowSum;
        groupTotalPrazo += rowPrazoSum;
        grandTotal += rowSum;
        grandTotalPrazo += rowPrazoSum;

        const rMedDiaria = divisorDiasExp > 0 ? Math.round(rowPrazoSum / divisorDiasExp) : 0;
        const rMedAtraso = divisorDiasExp > 0 ? Math.round(rowSum / divisorDiasExp) : rowSum;

        const solaInfo = getConsolidatedRowSola(r);
        let solaColClass = '';
        if (solaInfo.type === 'ok') solaColClass = ' class="sola-ok"';
        else if (solaInfo.type === 'flc') solaColClass = ' class="sola-flc"';
        else if (solaInfo.type === 'mixed') solaColClass = ' class="sola-mixed"';

        bodyRows += `
          <tr>
            <td style="text-align:left;">${isSerig ? r.serigrafia : r.apoio}</td>
            <td style="text-align:left; font-weight:bold;">${r.modelo}</td>
            <td>${r.pessApoio || ''}</td>
            <td>${r.freq || ''}</td>
            <td>${r.serigrafia || ''}</td>
            <td>${r.pintores || ''}</td>
            <td>${r.costura || ''}</td>
            <td>${r.pessCos || ''}</td>
            <td>${r.maqProg || ''}</td>
            <td>${r.montagem || ''}</td>
            <td>${r.pessMont || ''}</td>
            <td${solaColClass}>${solaInfo.text}</td>
            <td style="text-align:left;">${r.familia || ''}</td>
            ${dateCells}
            <td style="font-weight:bold;">${rowSum > 0 ? rowSum : ''}</td>
            <td>${rMedDiaria > 0 ? rMedDiaria : ''}</td>
            <td>${rMedAtraso > 0 ? rMedAtraso : ''}</td>
          </tr>
        `;
      });

      let subCells = printDatesList.map((_, i) => `<td>${groupDateSums[i] > 0 ? groupDateSums[i] : ''}</td>`).join('');
      const gMedDiaria = divisorDiasExp > 0 ? Math.round(groupTotalPrazo / divisorDiasExp) : 0;
      const gMedAtraso = divisorDiasExp > 0 ? Math.round(groupTotal / divisorDiasExp) : groupTotal;

      bodyRows += `
        <tr class="subtotal">
          <td colspan="13" style="text-align:left;"><strong>${gKey} Total</strong></td>
          ${subCells}
          <td><strong>${groupTotal > 0 ? groupTotal : ''}</strong></td>
          <td><strong>${gMedDiaria > 0 ? gMedDiaria : ''}</strong></td>
          <td><strong>${gMedAtraso > 0 ? gMedAtraso : ''}</strong></td>
        </tr>
      `;
    });

    let grandCells = printDatesList.map((_, i) => `<td>${grandDateSums[i] > 0 ? grandDateSums[i] : ''}</td>`).join('');
    const totMedDiaria = divisorDiasExp > 0 ? Math.round(grandTotalPrazo / divisorDiasExp) : 0;
    const totMedAtraso = divisorDiasExp > 0 ? Math.round(grandTotal / divisorDiasExp) : grandTotal;

    return `
      <table>
        <thead>${headersHtml}</thead>
        <tbody>
          ${bodyRows}
          <tr class="grandtotal">
            <td colspan="13" style="text-align:left;">TOTAL GERAL</td>
            ${grandCells}
            <td>${grandTotal}</td>
            <td>${totMedDiaria}</td>
            <td>${totMedAtraso}</td>
          </tr>
        </tbody>
      </table>
    `;
  }
}

function handlePrintDocument(targetTab = currentTab) {
  const titlesMap = {
    planoCorte: "MAPA DE PRODUÇÃO - PLANO DE CORTE",
    corte: "MAPA DE PRODUÇÃO - VISÃO CORTE",
    serigrafia: "MAPA DE PRODUÇÃO - VISÃO SERIGRAFIA",
    apoio: "MAPA DE PRODUÇÃO - VISÃO APOIO",
    retorno: "MAPA DE PRODUÇÃO - RETORNO DO ALINHAMENTO",
    entregaMes: "MAPA DE PRODUÇÃO - ENTREGA DO MÊS",
    programacao: "MAPA DE PRODUÇÃO - VISÃO HEIJUNKA"
  };
  const pageTitle = titlesMap[targetTab] || "MAPA DE PRODUÇÃO - PCP";

  const tableContentHtml = buildConsolidatedTableHtml(targetTab);
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    window.print();
    return;
  }

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>${pageTitle}</title>
      <style>
        @page { size: A4 landscape; margin: 4mm 3mm; }
        body {
          font-family: Arial, Helvetica, sans-serif;
          font-size: 7px;
          margin: 0;
          padding: 2px;
          color: #000;
          background: #fff;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        h2 { font-size: 10px; margin: 0 0 5px 0; text-transform: uppercase; font-weight: 800; }
        h3 { font-size: 8.5px; margin: 8px 0 3px 0; text-transform: uppercase; font-weight: 800; }
        table { width: 100%; border-collapse: collapse; font-family: "Courier New", Courier, monospace; }
        th { background-color: #0f172a !important; color: #ffffff !important; padding: 2.5px 2px; border: 1px solid #334155; font-size: 6.5px; text-align: center; font-weight: bold; }
        td { border: 1px solid #cbd5e1; padding: 2px 2px; text-align: center; font-size: 7px; white-space: nowrap; }
        .sola-ok { background-color: #bbf7d0 !important; color: #14532d !important; font-weight: bold !important; }
        .sola-flc { background-color: #fde68a !important; color: #78350f !important; font-weight: bold !important; }
        .sola-mixed { background: linear-gradient(90deg, #bbf7d0 50%, #fde68a 50%) !important; color: #0f172a !important; font-weight: bold !important; }
        .subtotal td { background-color: #cbd5e1 !important; font-weight: bold !important; border-top: 1px solid #94a3b8; border-bottom: 1.5px solid #64748b; color: #000 !important; }
        .grandtotal td { background-color: #94a3b8 !important; font-weight: 800 !important; color: #000 !important; border-top: 2px solid #475569; border-bottom: 2px solid #0f172a; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
      </style>
    </head>
    <body>
      <h2>${pageTitle}</h2>
      ${tableContentHtml}
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    try { printWindow.print(); } catch (e) { }
  }, 350);
}

function exportToExcelStyled(targetTab = currentTab) {
  const tableHtml = buildConsolidatedTableHtml(targetTab);
  const excelDocument = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 10pt; }
        table { border-collapse: collapse; }
        th { background-color: #0f172a; color: #ffffff; font-weight: bold; border: 1px solid #334155; padding: 5px 8px; text-align: center; }
        td { border: 1px solid #cbd5e1; padding: 4px 6px; font-size: 9.5pt; text-align: center; }
        .sola-ok { background-color: #bbf7d0; color: #14532d; font-weight: bold; }
        .sola-flc { background-color: #fde68a; color: #78350f; font-weight: bold; }
        .sola-mixed { background-color: #fef3c7; color: #0f172a; font-weight: bold; }
        .subtotal td { background-color: #cbd5e1; font-weight: bold; color: #0f172a; }
        .grandtotal td { background-color: #94a3b8; font-weight: bold; color: #020617; }
      </style>
    </head>
    <body>${tableHtml}</body>
    </html>
  `;

  const blob = new Blob(['﻿' + excelDocument], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `controle_pcp_${targetTab}_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
