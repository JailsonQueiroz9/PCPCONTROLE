/**
 * Configurações Globais e Estado da Aplicação
 */

const API_URL = "https://script.google.com/macros/s/AKfycbxAMkZt3szyJ9T2-Dp001LAzs-mmkzbMKLyAcL5crqB2mQegS9bsQchyLkYWantndkZ-Q/exec";
const CACHE_KEY = "DASHBOARD_PIVOT_DATA_MOBILE_V7";
const THEME_KEY = "PCP_THEME_PREFERENCE";

let currentTab = 'planoCorte';
let layoutMode = window.innerWidth >= 1024 ? 'table' : 'cards';
let rawApiRecords = [];
let activeSearchQuery = "";
let tabSearchQueries = {
  apoio: "",
  corte: "",
  serigrafia: "",
  retorno: "",
  planoCorte: "",
  entregaMes: "",
  programacao: ""
};
let sortDescending = true;
let retornoFilterMode = 'todos';

const tabDateFilters = {
  apoio: { start: '', end: '', allDates: [], sortedDates: [] },
  corte: { start: '', end: '', allDates: [], sortedDates: [] },
  serigrafia: { start: '', end: '', allDates: [], sortedDates: [] },
  retorno: { start: '', end: '', allDates: [], sortedDates: [] },
  planoCorte: { start: '', end: '', allDates: [], sortedDates: [] },
  entregaMes: { start: '', end: '', allDates: [], sortedDates: [] },
  programacao: { start: '', end: '', allDates: [], sortedDates: [] }
};

let dataApoio = [];
let dataCorte = [];
let dataSerigrafia = [];
let dataRetorno = [];
let dataPlanoCorte = [];
let dataEntregaMes = [];
let pcFilterStatusCorte = 'TODOS';
let pcFilterStatusFinal = 'TODOS';
let selectedApoioModeloFilter = new Set();
let selectedPlanoCorteAbastecidoFilter = new Set();
let customColumnWidths = {};

let selectedEntregaMesMonths = new Set();

let dataProgramacao = [];
let programacaoWeeksList = [];
let programacaoBrandFilter = 'TODAS';
let programacaoLinhaFilter = 'TODAS';
let programacaoSubTab = 'apoio'; // 'apoio' (Qtd._Apoio) | 'serigrafia' (Serig_Saldo)


const PROGRAMACAO_OVERRIDES_KEY = "PCP_PROGRAMACAO_OVERRIDES_V1";
const PROGRAMACAO_ROW_ORDER_KEY = "PCP_PROGRAMACAO_ROW_ORDER_V1";
let programacaoUserOverrides = {};
let programacaoCustomRowOrder = [];
try {
  programacaoUserOverrides = JSON.parse(localStorage.getItem(PROGRAMACAO_OVERRIDES_KEY) || '{}') || {};
  programacaoCustomRowOrder = JSON.parse(localStorage.getItem(PROGRAMACAO_ROW_ORDER_KEY) || '[]') || [];
} catch (e) {}


const PROGRAMACAO_SUMMARY_KEY = "PCP_PROGRAMACAO_SUMMARY_V1";
let programacaoSummaryParams = {};
try {
  programacaoSummaryParams = JSON.parse(localStorage.getItem(PROGRAMACAO_SUMMARY_KEY) || '{}') || {};
} catch (e) {}
