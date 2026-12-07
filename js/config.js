/**
 * Configurações Globais e Estado da Aplicação
 */

const API_URL = "https://script.google.com/macros/s/AKfycbxAMkZt3szyJ9T2-Dp001LAzs-mmkzbMKLyAcL5crqB2mQegS9bsQchyLkYWantndkZ-Q/exec";
const CACHE_KEY = "DASHBOARD_PIVOT_DATA_MOBILE_V7";
const THEME_KEY = "PCP_THEME_PREFERENCE";
const LAYOUT_KEY = "PCP_LAYOUT_PREFERENCE";

let currentTab = 'apoio';
let layoutMode = window.innerWidth >= 1024 ? 'table' : 'cards';
let rawApiRecords = [];
let activeSearchQuery = "";
let sortDescending = true;
let retornoFilterMode = 'todos';

const tabDateFilters = {
  apoio: { start: '', end: '', allDates: [], sortedDates: [] },
  corte: { start: '', end: '', allDates: [], sortedDates: [] },
  serigrafia: { start: '', end: '', allDates: [], sortedDates: [] },
  retorno: { start: '', end: '', allDates: [], sortedDates: [] }
};

let dataApoio = [];
let dataCorte = [];
let dataSerigrafia = [];
let dataRetorno = [];
