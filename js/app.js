/**
 * Controlador Principal, Eventos de Interface e Comunicação com API (Otimizado)
 */

const desktopMediaQuery = window.matchMedia('(min-width: 1024px)');
let searchDebounceTimer = null;
let renderRafId = null;

function scheduleTabRender(animate = false) {
  if (renderRafId) cancelAnimationFrame(renderRafId);
  renderRafId = requestAnimationFrame(() => {
    renderRafId = null;
    const prevWrap = document.querySelector('#cardsFeedContainer .desktop-matrix-wrapper');
    const st = prevWrap ? prevWrap.scrollTop : 0;
    const sl = prevWrap ? prevWrap.scrollLeft : 0;
    renderCurrentTab();
    const nextWrap = document.querySelector('#cardsFeedContainer .desktop-matrix-wrapper');
    if (nextWrap && (st > 0 || sl > 0)) {
      nextWrap.scrollTop = st;
      nextWrap.scrollLeft = sl;
    }
    if (animate) {
      const feed = document.getElementById('cardsFeedContainer');
      if (feed) {
        feed.classList.remove('view-transition-enter');
        void feed.offsetWidth;
        feed.classList.add('view-transition-enter');
      }
    }
  });
}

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
  scheduleTabRender(true);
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

function toggleLeftSidebar() {
  const sidebar = document.getElementById('leftNavSidebar');
  const backdrop = document.getElementById('leftSidebarBackdrop');
  const btnShowDesk = document.getElementById('btnShowLeftSidebarDesk');
  if (!sidebar) return;

  if (window.innerWidth >= 1024) {
    const isHiddenDesk = sidebar.classList.toggle('lg:hidden');
    if (btnShowDesk) {
      btnShowDesk.classList.toggle('hidden', !isHiddenDesk);
      btnShowDesk.classList.toggle('inline-flex', isHiddenDesk);
    }
  } else {
    const isClosed = sidebar.classList.contains('-translate-x-full');
    sidebar.classList.toggle('-translate-x-full', !isClosed);
    if (backdrop) backdrop.classList.toggle('hidden', !isClosed);
  }
}

function closeLeftSidebarMobile() {
  if (window.innerWidth < 1024) {
    const sidebar = document.getElementById('leftNavSidebar');
    const backdrop = document.getElementById('leftSidebarBackdrop');
    if (sidebar) sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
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

// Listener único delegado para fechar menus suspensos sem overhead
document.addEventListener('click', (e) => {
  const menu = document.getElementById('actionsMenu');
  if (menu && !menu.classList.contains('hidden')) {
    if (!menu.contains(e.target) && !e.target.closest('button[onclick*="toggleActionsMenu"]')) {
      menu.classList.add('hidden');
    }
  }

  const wrapper = document.getElementById('apoioModeloSelectorWrapper');
  const dd = document.getElementById('apoioModeloDropdown');
  if (wrapper && dd && !dd.classList.contains('hidden') && !wrapper.contains(e.target)) {
    dd.classList.add('hidden');
  }

  const mWrapper = document.getElementById('entregaMesMonthSelectorWrapper');
  const mDd = document.getElementById('entregaMesMonthDropdown');
  if (mWrapper && mDd && !mDd.classList.contains('hidden') && !mWrapper.contains(e.target)) {
    mDd.classList.add('hidden');
  }

  const pcAbWrapper = document.getElementById('planoCorteAbastecidoSelectorWrapper');
  const pcAbDd = document.getElementById('planoCorteAbastecidoDropdown');
  if (pcAbWrapper && pcAbDd && !pcAbDd.classList.contains('hidden') && !pcAbWrapper.contains(e.target)) {
    pcAbDd.classList.add('hidden');
  }
}, { passive: true });

let splashProgressTimer = null;

function updateSplashProgress(percent, message) {
  const bar = document.getElementById('splashProgressBar');
  const pctEl = document.getElementById('splashPercentText');
  const msgEl = document.getElementById('splashStatusText');
  if (bar) bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  if (pctEl) pctEl.textContent = `${Math.round(percent)}%`;
  if (msgEl && message) msgEl.textContent = message;
}

function startSplashAnimation() {
  const splash = document.getElementById('appSplashScreen');
  if (!splash) return;
  splash.classList.remove('hidden', 'opacity-0', 'pointer-events-none');

  let currentPct = 12;
  updateSplashProgress(currentPct, 'Conectando à base PCP...');

  if (splashProgressTimer) clearInterval(splashProgressTimer);
  splashProgressTimer = setInterval(() => {
    if (currentPct < 45) {
      currentPct += 7;
      updateSplashProgress(currentPct, 'Baixando ordens de produção...');
    } else if (currentPct < 78) {
      currentPct += 4;
      updateSplashProgress(currentPct, 'Sincronizando Plano de Corte...');
    } else if (currentPct < 90) {
      currentPct += 1;
      updateSplashProgress(currentPct, 'Indexando matrizes...');
    }
  }, 220);
}

function hideSplashScreen() {
  if (splashProgressTimer) {
    clearInterval(splashProgressTimer);
    splashProgressTimer = null;
  }
  updateSplashProgress(100, 'Concluído!');

  const splash = document.getElementById('appSplashScreen');
  if (!splash) return;

  setTimeout(() => {
    splash.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => {
      splash.classList.add('hidden');
    }, 450);
  }, 180);
}

window.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLayoutMode();

  const cached = sessionStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      rawApiRecords = JSON.parse(cached);
      prepareApiIndex();
      updateStatus('emerald', 'On');
      rebuildTabData(currentTab);
      renderCurrentTab();
      hideSplashScreen();
      fetchApiData(false, true);
      return;
    } catch (e) { }
  }

  startSplashAnimation();
  fetchApiData(false, false);
});

async function fetchApiData(forceRefresh = false, silentBackground = false) {
  const refreshIcon = document.getElementById('refreshIconSvg');
  const refreshIconMob = document.getElementById('refreshIconSvgMobile');
  if (refreshIcon) refreshIcon.classList.add('animate-spin-custom');
  if (refreshIconMob) refreshIconMob.classList.add('animate-spin-custom');

  if (!silentBackground) {
    updateStatus('amber', 'Sincronizando...');
    if (forceRefresh) startSplashAnimation();
  }

  try {
    const response = await fetch(API_URL, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    if (Array.isArray(data) && data.length > 0) {
      rawApiRecords = data;
      prepareApiIndex();
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
      } catch (storageErr) { }
      updateStatus('emerald', 'On');
    }
  } catch (err) {
    updateStatus(rawApiRecords.length > 0 ? 'emerald' : 'red', rawApiRecords.length > 0 ? 'On' : 'Offline');
  } finally {
    if (refreshIcon) refreshIcon.classList.remove('animate-spin-custom');
    if (refreshIconMob) refreshIconMob.classList.remove('animate-spin-custom');

    rebuildTabData(currentTab);
    renderCurrentTab();

    if (!silentBackground) {
      hideSplashScreen();
    }
  }
}

function toggleSortOrder() {
  sortDescending = !sortDescending;
  const lbl = document.getElementById('sortOrderLabel');
  if (lbl) lbl.textContent = sortDescending ? "Ordem: Crescente ↑" : "Ordem: Decrescente ↓";
  sortCurrentDataset();
  scheduleTabRender(false);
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
  scheduleTabRender(false);
}

function switchActiveTab(tabName) {
  if (currentTab === tabName) return;
  currentTab = tabName;

  const tabs = ['planoCorte', 'corte', 'serigrafia', 'apoio', 'retorno', 'entregaMes', 'programacao'];
  const inactiveDesk = "w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl font-semibold text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition text-left";
  const activeDesk = "w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl font-bold text-xs bg-blue-600 text-white shadow-xs cursor-pointer transition text-left";

  for (let i = 0; i < tabs.length; i++) {
    const t = tabs[i];
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    const elDesk = document.getElementById('tab' + cap + 'Desk');
    if (elDesk) elDesk.className = (t === tabName) ? activeDesk : inactiveDesk;
  }

  const logo = document.getElementById('badgeLogo');
  if (logo) {
    const badgeColors = {
      corte: "bg-emerald-600 shadow-emerald-600/30",
      serigrafia: "bg-purple-600 shadow-purple-600/30",
      retorno: "bg-teal-600 shadow-teal-600/30",
      planoCorte: "bg-indigo-600 shadow-indigo-600/30",
      entregaMes: "bg-rose-600 shadow-rose-600/30",
      programacao: "bg-amber-600 shadow-amber-600/30",
      apoio: "bg-blue-600 shadow-blue-600/30"
    };
    logo.className = `w-9 h-9 rounded-xl ${badgeColors[tabName] || badgeColors.apoio} flex items-center justify-center font-black text-white text-xs tracking-wider shadow-md flex-shrink-0`;
  }

  activeSearchQuery = tabSearchQueries[tabName] || "";
  const searchEl = document.getElementById('searchInput');
  if (searchEl) searchEl.value = activeSearchQuery;

  // Reconstrói APENAS a aba destino e renderiza no próximo frame com animação suave
  rebuildTabData(tabName);
  scheduleTabRender(true);
}

function onSearchInput(val) {
  const cleanVal = String(val || '').trim();
  tabSearchQueries[currentTab] = cleanVal;
  activeSearchQuery = cleanVal;

  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    rebuildTabData(currentTab);
    scheduleTabRender(false);
  }, 130);
}

function handleSearch(val) {
  onSearchInput(val);
}

function applyDateFilter() {
  const startEl = document.getElementById('modalDateStart');
  const endEl = document.getElementById('modalDateEnd');
  if (startEl) tabDateFilters[currentTab].start = startEl.value;
  if (endEl) tabDateFilters[currentTab].end = endEl.value;
  rebuildTabData(currentTab);
  scheduleTabRender(false);
  closeDateModal();
}

function clearDateFilter() {
  tabDateFilters[currentTab].start = "";
  tabDateFilters[currentTab].end = "";
  rebuildTabData(currentTab);
  scheduleTabRender(false);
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
  rebuildTabData(currentTab);
  scheduleTabRender(false);
}

function onProgramacaoBrandChange(val) {
  programacaoBrandFilter = String(val || 'TODAS').trim().toUpperCase();
  programacaoLinhaFilter = 'TODAS';
  const linhaSel = document.getElementById('programacaoLinhaFilterSelect');
  if (linhaSel) linhaSel.value = 'TODAS';
  rebuildTabData('programacao');
  renderTabProgramacao();
}

function onProgramacaoLinhaChange(val) {
  programacaoLinhaFilter = String(val || 'TODAS').trim().toUpperCase();
  rebuildTabData('programacao');
  renderTabProgramacao();
}

function switchProgramacaoSubTab(subTab) {
  const allowed = ['apoio', 'serigrafia', 'costura', 'montagem'];
  const nextSub = allowed.includes(subTab) ? subTab : 'apoio';
  if (programacaoSubTab === nextSub) return;
  programacaoSubTab = nextSub;

  const activeStyles = {
    apoio:      "px-3 py-1.5 rounded-lg text-xs font-black bg-amber-500 text-slate-950 shadow-2xs cursor-pointer transition",
    serigrafia: "px-3 py-1.5 rounded-lg text-xs font-black bg-purple-600 text-white shadow-2xs cursor-pointer transition",
    costura:    "px-3 py-1.5 rounded-lg text-xs font-black bg-emerald-600 text-white shadow-2xs cursor-pointer transition",
    montagem:   "px-3 py-1.5 rounded-lg text-xs font-black bg-cyan-600 text-white shadow-2xs cursor-pointer transition"
  };
  const inactiveStyle = "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition";

  const btnMap = {
    apoio:      document.getElementById('btnProgSubTabApoio'),
    serigrafia: document.getElementById('btnProgSubTabSerigrafia'),
    costura:    document.getElementById('btnProgSubTabCostura'),
    montagem:   document.getElementById('btnProgSubTabMontagem')
  };

  allowed.forEach(tabKey => {
    const btn = btnMap[tabKey];
    if (btn) {
      btn.className = (tabKey === nextSub) ? activeStyles[tabKey] : inactiveStyle;
    }
  });

  rebuildTabData('programacao');
  renderTabProgramacao();
}
