/**
 * Controlador Principal, Eventos de Interface e Comunicação com API
 */

const desktopMediaQuery = window.matchMedia('(min-width: 1024px)');

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light') {
    document.documentElement.classList.remove('dark');
  } else {
    document.documentElement.classList.add('dark');
  }
}

function initLayoutMode() {
  layoutMode = desktopMediaQuery.matches ? 'table' : 'cards';
}

function applyResponsiveLayout(isDesktop) {
  const nextMode = isDesktop ? 'table' : 'cards';
  if (layoutMode === nextMode) return;

  layoutMode = nextMode;
  renderCurrentTab();

  const feed = document.getElementById('cardsFeedContainer');
  if (feed) {
    feed.classList.remove('view-transition-enter');
    void feed.offsetWidth;
    feed.classList.add('view-transition-enter');
  }
}

desktopMediaQuery.addEventListener('change', (e) => {
  applyResponsiveLayout(e.matches);
});

function toggleThemeMode() {
  const html = document.documentElement;
  if (html.classList.contains('dark')) {
    html.classList.remove('dark');
    localStorage.setItem(THEME_KEY, 'light');
  } else {
    html.classList.add('dark');
    localStorage.setItem(THEME_KEY, 'dark');
  }
}

function toggleActionsMenu(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('actionsMenu');
  if (menu) menu.classList.toggle('hidden');
}

function closeActionsMenu() {
  const menu = document.getElementById('actionsMenu');
  if (menu && !menu.classList.contains('hidden')) {
    menu.classList.add('hidden');
  }
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('actionsMenu');
  if (menu && !menu.contains(e.target) && !e.target.closest('button[onclick*="toggleActionsMenu"]')) {
    closeActionsMenu();
  }
});

window.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLayoutMode();

  const cached = sessionStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      rawApiRecords = JSON.parse(cached);
      updateStatus('emerald', 'On');
      rebuildAllData();
      renderCurrentTab();
    } catch (e) { }
  }
  fetchApiData(false);
});

async function fetchApiData(forceRefresh = false) {
  const refreshIcon = document.getElementById('refreshIconSvg');
  const refreshIconMob = document.getElementById('refreshIconSvgMobile');
  if (refreshIcon) refreshIcon.classList.add('animate-spin-custom');
  if (refreshIconMob) refreshIconMob.classList.add('animate-spin-custom');
  updateStatus('amber', 'Carregando Dados...');

  try {
    const response = await fetch(API_URL, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    if (Array.isArray(data) && data.length > 0) {
      rawApiRecords = data;
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
      updateStatus('emerald', 'On');
    }
  } catch (err) {
    updateStatus(rawApiRecords.length > 0 ? 'emerald' : 'red', rawApiRecords.length > 0 ? 'On' : 'Offline');
  } finally {
    if (refreshIcon) refreshIcon.classList.remove('animate-spin-custom');
    if (refreshIconMob) refreshIconMob.classList.remove('animate-spin-custom');
    rebuildAllData();
    renderCurrentTab();
  }
}

function toggleSortOrder() {
  sortDescending = !sortDescending;
  document.getElementById('sortOrderLabel').textContent = sortDescending ? "Ordem: Crescente ↑" : "Ordem: Decrescente ↓";
  sortCurrentDataset();
  renderCurrentTab();
}

function setRetornoFilter(mode) {
  retornoFilterMode = mode;
  const bTodos = document.getElementById('subBtnRetornoTodos');
  const bEnf = document.getElementById('subBtnRetornoEnf');
  const bSerig = document.getElementById('subBtnRetornoSerig');
  const actClass = "px-3 py-1.5 rounded-lg font-bold bg-teal-600 text-white cursor-pointer transition";
  const inactClass = "px-3 py-1.5 rounded-lg font-semibold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-800 cursor-pointer transition";

  if (bTodos) bTodos.className = (mode === 'todos') ? actClass : inactClass;
  if (bEnf) bEnf.className = (mode === 'ENF') ? actClass : inactClass;
  if (bSerig) bSerig.className = (mode === 'SERIG') ? actClass : inactClass;
  renderCurrentTab();
}

function switchActiveTab(tabName) {
  if (currentTab === tabName) return;
  currentTab = tabName;

  const tabs = ['apoio', 'corte', 'serigrafia', 'retorno', 'planoCorte'];
  const inactiveMobile = "px-3.5 py-1.5 rounded-full font-semibold bg-slate-200 text-slate-700 dark:bg-slate-900 dark:text-slate-400 border border-slate-300 dark:border-slate-800 flex-shrink-0 cursor-pointer transition";
  const activeMobile = "px-3.5 py-1.5 rounded-full font-bold flex items-center space-x-1.5 bg-blue-600 text-white shadow-sm flex-shrink-0 cursor-pointer transition";

  const inactiveDesk = "px-3.5 py-1.5 rounded-full font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-800 cursor-pointer transition";
  const activeDesk = "px-3.5 py-1.5 rounded-full font-bold flex items-center space-x-1.5 bg-blue-600 text-white shadow-xs cursor-pointer transition";

  tabs.forEach(t => {
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    const elMob = document.getElementById('tab' + cap);
    const elDesk = document.getElementById('tab' + cap + 'Desk');
    if (elMob) elMob.className = (t === tabName) ? activeMobile : inactiveMobile;
    if (elDesk) elDesk.className = (t === tabName) ? activeDesk : inactiveDesk;
  });

  const logo = document.getElementById('badgeLogo');
  if (tabName === 'corte') logo.className = "w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md shadow-emerald-600/30 flex-shrink-0";
  else if (tabName === 'serigrafia') logo.className = "w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md shadow-purple-600/30 flex-shrink-0";
  else if (tabName === 'retorno') logo.className = "w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md shadow-teal-600/30 flex-shrink-0";
  else if (tabName === 'planoCorte') logo.className = "w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md shadow-indigo-600/30 flex-shrink-0";
  else logo.className = "w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md shadow-blue-600/30 flex-shrink-0";

  rebuildAllData();
  renderCurrentTab();
}

function onSearchInput(val) {
  activeSearchQuery = val.trim();
  rebuildAllData();
  renderCurrentTab();
}

function applyDateFilter() {
  const startEl = document.getElementById('modalDateStart');
  const endEl = document.getElementById('modalDateEnd');
  if (startEl) tabDateFilters[currentTab].start = startEl.value;
  if (endEl) tabDateFilters[currentTab].end = endEl.value;
  rebuildAllData();
  renderCurrentTab();
  closeDateModal();
}

function clearDateFilter() {
  tabDateFilters[currentTab].start = "";
  tabDateFilters[currentTab].end = "";
  rebuildAllData();
  renderCurrentTab();
  closeDateModal();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { });
  });
}

function onPlanoCorteFilterChange() {
  const sc = document.getElementById('pcStatusCorteFilter');
  const sf = document.getElementById('pcStatusFinalFilter');
  pcFilterStatusCorte = sc ? sc.value : 'TODOS';
  pcFilterStatusFinal = sf ? sf.value : 'TODOS';
  rebuildAllData();
  renderCurrentTab();
}
