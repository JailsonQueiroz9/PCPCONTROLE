/**
 * Geração de Relatórios Consolidados (Impressão e Excel)
 */

function buildConsolidatedTableHtml() {
  const isCorte = (currentTab === 'corte');
  const isSerig = (currentTab === 'serigrafia');
  const isRetorno = (currentTab === 'retorno');

  if (isCorte) {
    const printDatesList = tabDateFilters.corte.sortedDates;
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
        let daysAuto = 0;
        let daysManual = 0;
        let cellsHtml = "";

        printDatesList.forEach((dk, i) => {
          const v = r.dates[dk] || { auto: 0, manual: 0 };
          rowAutoSum += v.auto;
          rowManualSum += v.manual;
          if (v.auto > 0) daysAuto++;
          if (v.manual > 0) daysManual++;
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

        const avgAuto = daysAuto > 0 ? Math.round(rowAutoSum / daysAuto) : 0;
        const avgManual = daysManual > 0 ? Math.round(rowManualSum / daysManual) : 0;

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
      let subDaysAuto = 0;
      let subDaysManual = 0;
      printDatesList.forEach((_, i) => {
        if (groupAutoDates[i] > 0) subDaysAuto++;
        if (groupManualDates[i] > 0) subDaysManual++;
        subCells += `<td>${groupAutoDates[i] > 0 ? groupAutoDates[i] : ''}</td><td>${groupManualDates[i] > 0 ? groupManualDates[i] : ''}</td>`;
      });

      const groupAvgAuto = subDaysAuto > 0 ? Math.round(groupAutoSum / subDaysAuto) : 0;
      const groupAvgManual = subDaysManual > 0 ? Math.round(groupManualSum / subDaysManual) : 0;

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
    let gDaysAuto = 0;
    let gDaysManual = 0;
    printDatesList.forEach((_, i) => {
      if (grandAutoDates[i] > 0) gDaysAuto++;
      if (grandManualDates[i] > 0) gDaysManual++;
      grandCells += `<td>${grandAutoDates[i] > 0 ? grandAutoDates[i] : ''}</td><td>${grandManualDates[i] > 0 ? grandManualDates[i] : ''}</td>`;
    });

    const gAvgAuto = gDaysAuto > 0 ? Math.round(grandAutoAll / gDaysAuto) : 0;
    const gAvgManual = gDaysManual > 0 ? Math.round(grandManualAll / gDaysManual) : 0;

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
      </tr>
    `;

    let bodyRows = "";
    let grandTotal = 0;
    const grandDateSums = new Int32Array(printDatesList.length);

    sortedGroupKeys.forEach(gKey => {
      const rows = groupsMap.get(gKey);
      const groupDateSums = new Int32Array(printDatesList.length);
      let groupTotal = 0;

      rows.forEach(r => {
        let rowSum = 0;
        let dateCells = printDatesList.map((dk, i) => {
          const val = r.dates[dk] || 0;
          if (val > 0) {
            rowSum += val;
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
        grandTotal += rowSum;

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
          </tr>
        `;
      });

      let subCells = printDatesList.map((_, i) => `<td>${groupDateSums[i] > 0 ? groupDateSums[i] : ''}</td>`).join('');
      bodyRows += `
        <tr class="subtotal">
          <td colspan="13" style="text-align:left;"><strong>${gKey} Total</strong></td>
          ${subCells}
          <td><strong>${groupTotal > 0 ? groupTotal : ''}</strong></td>
        </tr>
      `;
    });

    let grandCells = printDatesList.map((_, i) => `<td>${grandDateSums[i] > 0 ? grandDateSums[i] : ''}</td>`).join('');
    return `
      <table>
        <thead>${headersHtml}</thead>
        <tbody>
          ${bodyRows}
          <tr class="grandtotal">
            <td colspan="13" style="text-align:left;">TOTAL GERAL</td>
            ${grandCells}
            <td>${grandTotal}</td>
          </tr>
        </tbody>
      </table>
    `;
  }
}

function handlePrintDocument() {
  let pageTitle = "MAPA DE PRODUÇÃO - APOIO";
  if (currentTab === 'corte') pageTitle = "MAPA DE PRODUÇÃO - VISÃO CORTE";
  if (currentTab === 'serigrafia') pageTitle = "MAPA DE PRODUÇÃO - VISÃO SERIGRAFIA";
  if (currentTab === 'retorno') pageTitle = "MAPA DE PRODUÇÃO - RETORNO DO ALINHAMENTO";

  const tableContentHtml = buildConsolidatedTableHtml();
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

function exportToExcelStyled() {
  const tableHtml = buildConsolidatedTableHtml();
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

  const blob = new Blob(['\ufeff' + excelDocument], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `controle_pcp_${currentTab}_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
