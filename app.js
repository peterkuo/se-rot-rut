'use strict';

const el = id => document.getElementById(id);
const storageKey = 'se-rot-rut.language';
const stateKey = 'se-rot-rut.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const SAMPLE_STATE = Object.freeze({
  type: 'rot',
  persons: 1,
  vatMode: 'incl',
  tempRot50: false,
  labourSek: 40000,
  materialSek: 10000,
  priorRotSek: 0,
  priorRutSek: 0,
  paymentDate: '',
  contractor: '',
  customer: '',
  property: '',
  invoiceRef: ''
});

const EMPTY_STATE = Object.freeze({
  type: 'rot',
  persons: 1,
  vatMode: 'incl',
  tempRot50: false,
  labourSek: 0,
  materialSek: 0,
  priorRotSek: 0,
  priorRutSek: 0,
  paymentDate: '',
  contractor: '',
  customer: '',
  property: '',
  invoiceRef: ''
});

let state = loadState();
let undoSnapshot = null;
let toastTimer = 0;

function isUpdateBusy() {
  return Boolean(undoSnapshot);
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? (options.canUndo ? 4500 : 1800);
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (undoBtn) {
    undoBtn.hidden = !options.canUndo;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (undoBtn) undoBtn.hidden = true;
    undoSnapshot = null;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return { ...SAMPLE_STATE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...SAMPLE_STATE };
    const norm = normalizeConfig(parsed);
    return {
      ...norm,
      invalidDrafts: Object.fromEntries(Object.entries(parsed.invalidDrafts || {}).filter(([key, value]) =>
        ['labour','material','priorRot','priorRut'].includes(key) && typeof value === 'string' &&
        parseAmountInput(value, amountLimit(key)) === null)),
      contractor: typeof parsed.contractor === 'string' ? parsed.contractor.slice(0, 120) : '',
      customer: typeof parsed.customer === 'string' ? parsed.customer.slice(0, 120) : '',
      property: typeof parsed.property === 'string' ? parsed.property.slice(0, 120) : '',
      invoiceRef: typeof parsed.invoiceRef === 'string' ? parsed.invoiceRef.slice(0, 60) : ''
    };
  } catch {
    return { ...SAMPLE_STATE };
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatSekFromOre(ore, code) {
  const sek = ore / ORE_PER_SEK;
  const hasDecimals = ore % ORE_PER_SEK !== 0;
  const locale = code === 'sv' ? 'sv-SE' : 'en-GB';
  const formatted = sek.toLocaleString(locale, {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  });
  return formatted + ' kr';
}

const moneyFields = ['labour','material','priorRot','priorRut'];
function amountLimit(key) {
  return key.startsWith('prior') ? MAX_PRIOR_SEK : MAX_SEK;
}

function formatInputValue(num) {
  if (!num) return '0';
  return String(Math.round(num * 100) / 100);
}

function tpl(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, (_, k) => (Object.hasOwn(vars, k) ? vars[k] : ''));
}

function syncInputsFromState() {
  el('labourInput').value = formatInputValue(state.labourSek);
  el('materialInput').value = formatInputValue(state.materialSek);
  el('priorRotInput').value = state.priorRotSek ? formatInputValue(state.priorRotSek) : '0';
  el('priorRutInput').value = state.priorRutSek ? formatInputValue(state.priorRutSek) : '0';
  for (const [key,value] of Object.entries(state.invalidDrafts || {})) el(key+'Input').value = value;
  el('tempRot50Toggle').checked = Boolean(state.tempRot50);
  el('paymentDateInput').value = state.paymentDate || '';
  el('contractorInput').value = state.contractor || '';
  el('customerInput').value = state.customer || '';
  el('propertyInput').value = state.property || '';
  el('invoiceRefInput').value = state.invoiceRef || '';
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = calculateRotRut(state);
  const typeLabel = res.config.type === 'rut' ? 'RUT' : 'ROT';

  // Law reviewDue yellow banner (R130/R196) — warns when past reviewDue while keeping calculator open.
  const reviewBanner = el('lawReviewBanner');
  if (reviewBanner) {
    reviewBanner.hidden = !isLawReviewDue();
  }

  // Segmented buttons pressed states
  el('typeRotBtn').setAttribute('aria-pressed', String(state.type === 'rot'));
  el('typeRutBtn').setAttribute('aria-pressed', String(state.type === 'rut'));
  el('persons1Btn').setAttribute('aria-pressed', String(state.persons === 1));
  el('persons2Btn').setAttribute('aria-pressed', String(state.persons === 2));
  el('vatInclBtn').setAttribute('aria-pressed', String(state.vatMode === 'incl'));
  el('vatExclBtn').setAttribute('aria-pressed', String(state.vatMode === 'excl'));

  // Update ROT card title if temp 50% is toggled
  el('typeRotTitle').textContent = state.tempRot50 ? t.typeRotTitleTemp : t.typeRotTitle;

  // Date window hint
  const dateHint = el('tempDateHint');
  dateHint.hidden = !isTempRot50Date(state.paymentDate);

  const drafts = state.invalidDrafts || {};
  const blocked = Object.keys(drafts).length > 0;
  for (const key of moneyFields) {
    const bad = Object.hasOwn(drafts,key);
    const hint = el(key+'Error');
    el(key+'Input').setAttribute('aria-invalid',String(bad));
    hint.hidden = !bad;
    hint.textContent = tpl(t.amountError, {max: amountLimit(key)});
  }
  el('copySummaryBtn').disabled = el('printBtn').disabled = blocked;
  el('printSheet').hidden = blocked;
  if (blocked) {
    for (const id of ['heroDeductionBadge','heroSubNote','bdGrossVal','bdDedVal','bdCustVal','mobileCustomerPays',
      'mobileDeductionChip','mobileCapLeft','capCombinedMeta','capRotMeta','capCombinedRem','capRotRem','ratePill']) {
      el(id).textContent = '—';
    }
    for (const node of document.querySelectorAll('[id^="cap"][id$="Bar"]')) node.style.width = '0%';
    el('heroCustomerPays').textContent = t.paused;
    el('capWarning').hidden = true;
    return;
  }
  // Hero & breakdown
  const custText = formatSekFromOre(res.customerPaysOre, code);
  const dedText = formatSekFromOre(res.deductionOre, code);
  const grossText = formatSekFromOre(res.grossTotalOre, code);

  const pctSign = code === 'sv' ? ' %' : '%';
  el('ratePill').textContent = `${typeLabel} ${res.ratePct}${pctSign}` + (state.persons === 2 ? ' · 2×' : '');
  el('heroCustomerPays').textContent = custText;
  el('heroDeductionBadge').textContent = tpl(t.heroDeductionBadge, {
    type: typeLabel,
    rate: String(res.ratePct),
    deduction: '−' + dedText
  });

  const subParts = [];
  if (state.vatMode === 'excl') {
    subParts.push(tpl(t.heroVatConverted, {
      gross: grossText,
      vat: formatSekFromOre(res.totalVatOre, code)
    }));
  }
  if (state.persons === 2 && res.deductionOre > 0) {
    subParts.push(tpl(t.heroSplitNote, {
      p1: formatSekFromOre(res.personSharesOre[0], code),
      p2: formatSekFromOre(res.personSharesOre[1], code)
    }));
  }
  const subNode = el('heroSubNote');
  if (subParts.length) {
    subNode.textContent = subParts.join(' · ');
    subNode.hidden = false;
  } else {
    subNode.hidden = true;
  }

  el('bdGrossVal').textContent = grossText;
  el('bdDedVal').textContent = dedText;
  el('bdCustVal').textContent = custText;

  // Mobile sticky live summary
  el('mobileCustomerPays').textContent = custText;
  el('mobileDeductionChip').textContent = `${typeLabel} −${dedText}`;
  el('mobileCapLeft').textContent = formatSekFromOre(res.remainingCombinedAfterOre, code);

  // Cap gauges
  const priorCombPct = Math.min(100, (res.priorCombinedOre / res.maxCombinedCapOre) * 100);
  const curCombPct = Math.min(100 - priorCombPct, ((res.afterCombinedUsedOre - res.priorCombinedOre) / res.maxCombinedCapOre) * 100);
  el('capCombinedMeta').textContent = `${formatSekFromOre(res.afterCombinedUsedOre, code)} / ${formatSekFromOre(res.maxCombinedCapOre, code)}`;
  el('capCombinedPriorBar').style.width = priorCombPct.toFixed(2) + '%';
  el('capCombinedCurBar').style.width = curCombPct.toFixed(2) + '%';
  el('capCombinedCurBar').parentElement.classList.toggle('is-capped', res.capLimited && res.limitReason === 'combined_cap');
  el('capCombinedRem').textContent = tpl(t.capRemaining, {
    rem: formatSekFromOre(res.remainingCombinedAfterOre, code)
  });

  const capRotRow = el('capRotRow');
  capRotRow.hidden = state.type !== 'rot';
  const priorRotPct = Math.min(100, (res.priorRotOre / res.maxRotCapOre) * 100);
  const curRotPct = Math.min(100 - priorRotPct, ((res.afterRotUsedOre - res.priorRotOre) / res.maxRotCapOre) * 100);
  el('capRotMeta').textContent = `${formatSekFromOre(res.afterRotUsedOre, code)} / ${formatSekFromOre(res.maxRotCapOre, code)}`;
  el('capRotPriorBar').style.width = priorRotPct.toFixed(2) + '%';
  el('capRotCurBar').style.width = curRotPct.toFixed(2) + '%';
  el('capRotCurBar').parentElement.classList.toggle('is-capped', res.capLimited && res.limitReason === 'rot_subcap');
  el('capRotRem').textContent = tpl(t.capRemaining, {
    rem: formatSekFromOre(res.remainingRotAfterOre, code)
  });

  const capWarn = el('capWarning');
  if (res.capLimited) {
    const capText = formatSekFromOre(res.limitReason === 'rot_subcap' ? res.maxRotCapOre : res.maxCombinedCapOre, code);
    const shortText = formatSekFromOre(res.capShortfallOre, code);
    capWarn.textContent = tpl(res.limitReason === 'rot_subcap' ? t.capWarnRot : t.capWarnCombined, {
      cap: capText,
      short: shortText
    });
    capWarn.hidden = false;
  } else {
    capWarn.hidden = true;
  }

  // Render A4 Print Sheet
  renderPrintSheet(res, t, code, typeLabel);
}

function addPrintRow(tbody, label, excl, vat, incl, cls = '') {
  const tr = document.createElement('tr');
  if (cls) tr.className = cls;
  const cells = [label, excl, vat, incl];
  cells.forEach((val, idx) => {
    const td = document.createElement('td');
    if (idx > 0) td.className = 'num';
    td.textContent = val;
    tr.append(td);
  });
  tbody.append(tr);
}

function renderPrintSheet(res, t, code, typeLabel) {
  const metaList = el('printMetaList');
  metaList.textContent = '';
  const metaPairs = [
    [t.printType, `${typeLabel} (${res.ratePct}%) · ${state.persons} pers`],
    [t.printPayDate, state.paymentDate || LAW_META.taxYear],
    [t.printContractor, state.contractor.trim()],
    [t.printCustomer, state.customer.trim()],
    [t.printProperty, state.property.trim()],
    [t.printRef, state.invoiceRef.trim()]
  ].filter(([, val]) => Boolean(val));

  for (const [k, v] of metaPairs) {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = k;
    dd.textContent = v;
    wrap.append(dt, dd);
    metaList.append(wrap);
  }

  const tbody = el('printBody');
  tbody.textContent = '';
  const labourExcl = Math.round((res.labourInclOre * 100) / (100 + VAT_RATE_PCT));
  const labourVat = res.labourInclOre - labourExcl;
  const matExcl = Math.round((res.materialInclOre * 100) / (100 + VAT_RATE_PCT));
  const matVat = res.materialInclOre - matExcl;

  addPrintRow(tbody, t.printRowLabour, formatSekFromOre(labourExcl, code), formatSekFromOre(labourVat, code), formatSekFromOre(res.labourInclOre, code));
  addPrintRow(tbody, t.printRowMaterial, formatSekFromOre(matExcl, code), formatSekFromOre(matVat, code), formatSekFromOre(res.materialInclOre, code));
  addPrintRow(tbody, t.printRowGross, formatSekFromOre(res.grossExclVatOre, code), formatSekFromOre(res.totalVatOre, code), formatSekFromOre(res.grossTotalOre, code), 'is-total');
  addPrintRow(tbody, tpl(t.printRowDed, { type: typeLabel, rate: String(res.ratePct) }), '—', '—', '−' + formatSekFromOre(res.deductionOre, code), 'is-ded');
  addPrintRow(tbody, t.printRowDue, '—', '—', formatSekFromOre(res.customerPaysOre, code), 'is-due');

  const splitNode = el('printSplitNote');
  if (state.persons === 2 && res.deductionOre > 0) {
    splitNode.textContent = `${tpl(t.printSplitRow, { n: '2' })}: ${formatSekFromOre(res.personSharesOre[0], code)} + ${formatSekFromOre(res.personSharesOre[1], code)}`;
    splitNode.hidden = false;
  } else {
    splitNode.hidden = true;
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.docTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'se-rot-rut', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function switchTab(activeId) {
  const isCalc = activeId === 'tabCalc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabQuota').setAttribute('aria-selected', String(!isCalc));
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelQuota').classList.toggle('is-active', !isCalc);
}

el('tabCalc').onclick = () => switchTab('tabCalc');
el('tabQuota').onclick = () => switchTab('tabQuota');

el('typeRotBtn').onclick = () => {
  state.type = 'rot';
  saveState();
  render();
};
el('typeRutBtn').onclick = () => {
  state.type = 'rut';
  saveState();
  render();
};
el('persons1Btn').onclick = () => {
  state.persons = 1;
  saveState();
  render();
};
el('persons2Btn').onclick = () => {
  state.persons = 2;
  saveState();
  render();
};
el('vatInclBtn').onclick = () => {
  state.vatMode = 'incl';
  saveState();
  render();
};
el('vatExclBtn').onclick = () => {
  state.vatMode = 'excl';
  saveState();
  render();
};

for (const key of moneyFields) {
  const input = el(key + 'Input');
  input.addEventListener('input', () => {
    const value = parseAmountInput(input.value, amountLimit(key));
    const drafts = { ...state.invalidDrafts };
    if (value === null) drafts[key] = input.value;
    else {
      delete drafts[key];
      state[key + 'Sek'] = value;
    }
    state.invalidDrafts = drafts;
    saveState();
    render();
  });
}

for (const btn of document.querySelectorAll('.preset-btn')) {
  btn.addEventListener('click', () => {
    const val = Number(btn.dataset.preset);
    if (!Number.isFinite(val)) return;
    state.labourSek = val;
    state.invalidDrafts = { ...state.invalidDrafts };
    delete state.invalidDrafts.labour;
    el('labourInput').value = formatInputValue(val);
    saveState();
    render();
  });
}

el('tempRot50Toggle').addEventListener('change', e => {
  state.tempRot50 = Boolean(e.target.checked);
  saveState();
  render();
});

el('paymentDateInput').addEventListener('change', e => {
  const val = e.target.value;
  state.paymentDate = parseIsoDateUtc(val) !== null ? val : '';
  if (state.paymentDate) {
    state.tempRot50 = isTempRot50Date(state.paymentDate);
    el('tempRot50Toggle').checked = state.tempRot50;
  }
  saveState();
  render();
});

for (const [id, key] of [
  ['contractorInput', 'contractor'],
  ['customerInput', 'customer'],
  ['propertyInput', 'property'],
  ['invoiceRefInput', 'invoiceRef']
]) {
  el(id).addEventListener('input', e => {
    state[key] = e.target.value;
    saveState();
    render();
  });
}

el('loadSampleBtn').onclick = () => {
  undoSnapshot = { ...state };
  state = { ...SAMPLE_STATE };
  syncInputsFromState();
  saveState();
  render();
  showToast(messages[currentLang()].sampleLoaded, { canUndo: true });
};

el('resetBtn').onclick = () => {
  undoSnapshot = { ...state };
  state = { ...EMPTY_STATE };
  syncInputsFromState();
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { canUndo: true });
};

el('resetAllBtn').onclick = () => {
  undoSnapshot = { ...state };
  state = { ...EMPTY_STATE };
  try { localStorage.removeItem(stateKey); } catch {}
  syncInputsFromState();
  render();
  const row = el('dialogUndoRow');
  if (row) row.hidden = false;
};

el('dialogUndoBtn').onclick = () => {
  if (!undoSnapshot) return;
  state = { ...undoSnapshot };
  undoSnapshot = null;
  syncInputsFromState();
  saveState();
  render();
  const row = el('dialogUndoRow');
  if (row) row.hidden = true;
};

dialog.addEventListener('close', () => {
  const row = el('dialogUndoRow');
  if (row) row.hidden = true;
  undoSnapshot = null;
});

if (undoBtn) {
  undoBtn.onclick = () => {
    if (!undoSnapshot) return;
    state = { ...undoSnapshot };
    undoSnapshot = null;
    syncInputsFromState();
    saveState();
    render();
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  };
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

el('copySummaryBtn').onclick = async () => {
  const code = currentLang();
  const t = messages[code];
  const res = calculateRotRut(state);
  const typeLabel = res.config.type === 'rut' ? 'RUT' : 'ROT';
  const summary = tpl(t.summaryTemplate, {
    type: typeLabel,
    rate: String(res.ratePct),
    persons: String(state.persons),
    labour: formatSekFromOre(res.labourInclOre, code),
    material: formatSekFromOre(res.materialInclOre, code),
    gross: formatSekFromOre(res.grossTotalOre, code),
    deduction: formatSekFromOre(res.deductionOre, code),
    customer: formatSekFromOre(res.customerPaysOre, code),
    remCombined: formatSekFromOre(res.remainingCombinedAfterOre, code)
  });
  const ok = await copyText(summary);
  showToast(ok ? t.copied : t.copyFailed);
};

el('printBtn').onclick = () => {
  render();
  if (typeof window.print === 'function') window.print();
};

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const code = currentLang();
    const t = messages[code];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await copyText(summary);
    showToast(ok ? t.shareCopied : t.shareFailed);
  };
}

syncInputsFromState();
translate();
