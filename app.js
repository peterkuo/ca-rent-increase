'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'ca-rent-increase.language';
const stateStorageKey = 'ca-rent-increase.state';
const SCHEMA_VERSION = 1;

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const toastUndo = el('toastUndo');
let toastTimer = 0;
let undoSnapshot = null;

function showToast(message, durationMs = 1800, onUndo = null) {
  if (!toast || !toastMsg) return;
  clearTimeout(toastTimer);
  toastMsg.textContent = String(message ?? '');
  if (toastUndo) {
    if (typeof onUndo === 'function') {
      toastUndo.hidden = false;
      toastUndo.onclick = () => {
        hideToast();
        onUndo();
      };
    } else {
      toastUndo.hidden = true;
      toastUndo.onclick = null;
    }
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (toastUndo) {
    toastUndo.hidden = true;
    toastUndo.onclick = null;
  }
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

// Global error escape hatch so corrupt state never leaves a dead screen.
function showCrashBanner() {
  const banner = el('crashFallback');
  if (banner) banner.hidden = false;
}
window.addEventListener('error', showCrashBanner);
window.addEventListener('unhandledrejection', showCrashBanner);
el('recoverBtn').onclick = () => {
  try { localStorage.removeItem(stateStorageKey); } catch {}
  el('crashFallback').hidden = true;
  state = { ...DEFAULT_STATE };
  syncFormControls();
  renderEvaluation();
};

const DEFAULT_STATE = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  province: 'ON',
  year: 2026,
  currentRent: '2000',
  proposedRent: '2042',
  onOccupancy: 'pre2018',
  onForm: 'N1',
  bcTenancy: 'standard',
  bcForm: 'RTB-7',
  qcSectionF: 'standard',
  qcMaxDisclosed: true,
  qcLeaseTerm: '12_plus',
  noticeDate: '2026-03-15',
  effectiveDate: '2026-07-01',
  lastIncreaseDate: ''
});

const PRESETS = {
  onCtrl: {
    province: 'ON', year: 2026, currentRent: '2200', proposedRent: '2246.20',
    onOccupancy: 'pre2018', onForm: 'N1',
    noticeDate: '2026-03-15', effectiveDate: '2026-07-01', lastIncreaseDate: '2025-07-01'
  },
  onExempt: {
    province: 'ON', year: 2026, currentRent: '2500', proposedRent: '2850',
    onOccupancy: 'post2018', onForm: 'N1',
    noticeDate: '2026-05-01', effectiveDate: '2026-07-01', lastIncreaseDate: '2025-07-01'
  },
  bc: {
    province: 'BC', year: 2026, currentRent: '2400', proposedRent: '2455.20',
    bcTenancy: 'standard', bcForm: 'RTB-7',
    noticeDate: '2026-03-31', effectiveDate: '2026-07-01', lastIncreaseDate: '2025-07-01'
  },
  qc: {
    province: 'QC', year: 2026, currentRent: '1650', proposedRent: '1750',
    qcSectionF: 'section_f', qcMaxDisclosed: true, qcLeaseTerm: '12_plus',
    noticeDate: '2026-02-15', effectiveDate: '2026-07-01', lastIncreaseDate: ''
  }
};

function sanitizeState(raw) {
  const s = { ...DEFAULT_STATE };
  if (!raw || typeof raw !== 'object') return s;
  if (['ON', 'BC', 'QC'].includes(raw.province)) s.province = raw.province;
  if ([2025, 2026, 2027].includes(Number(raw.year))) s.year = Number(raw.year);
  if (raw.currentRent !== undefined && /^\d{0,7}(?:\.\d{0,2})?$/.test(String(raw.currentRent))) {
    s.currentRent = String(raw.currentRent);
  }
  if (raw.proposedRent !== undefined && /^\d{0,7}(?:\.\d{0,2})?$/.test(String(raw.proposedRent))) {
    s.proposedRent = String(raw.proposedRent);
  }
  if (['pre2018', 'post2018', 'other_exempt'].includes(raw.onOccupancy)) s.onOccupancy = raw.onOccupancy;
  if (['N1', 'informal'].includes(raw.onForm)) s.onForm = raw.onForm;
  if (['standard', 'exempt'].includes(raw.bcTenancy)) s.bcTenancy = raw.bcTenancy;
  if (['RTB-7', 'informal'].includes(raw.bcForm)) s.bcForm = raw.bcForm;
  if (['standard', 'section_f'].includes(raw.qcSectionF)) s.qcSectionF = raw.qcSectionF;
  if (typeof raw.qcMaxDisclosed === 'boolean') s.qcMaxDisclosed = raw.qcMaxDisclosed;
  else if (raw.qcMaxDisclosed === '0' || raw.qcMaxDisclosed === 'false') s.qcMaxDisclosed = false;
  if (['12_plus', 'under_12'].includes(raw.qcLeaseTerm)) s.qcLeaseTerm = raw.qcLeaseTerm;
  for (const dk of ['noticeDate', 'effectiveDate', 'lastIncreaseDate']) {
    if (typeof raw[dk] === 'string' && (raw[dk] === '' || parseIsoDate(raw[dk]))) {
      s[dk] = raw[dk];
    }
  }
  return s;
}

function loadStateFromHash() {
  if (!location.hash || location.hash.length < 2) return null;
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('prov') && !p.has('cur')) return null;
  return sanitizeState({
    province: p.get('prov'),
    year: p.get('yr'),
    currentRent: p.get('cur'),
    proposedRent: p.get('prop'),
    onOccupancy: p.get('occ'),
    onForm: p.get('onf'),
    bcTenancy: p.get('bct'),
    bcForm: p.get('bcf'),
    qcSectionF: p.get('qcf'),
    qcMaxDisclosed: p.get('qcd'),
    qcLeaseTerm: p.get('qct'),
    noticeDate: p.get('nd') ?? '',
    effectiveDate: p.get('ed') ?? '',
    lastIncreaseDate: p.get('ld') ?? ''
  });
}

function loadSavedState() {
  const fromHash = loadStateFromHash();
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return { ...DEFAULT_STATE };
    return sanitizeState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state = loadSavedState();

function persistState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify({ ...state, schemaVersion: SCHEMA_VERSION }));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE + ' · Beta by TaiOne';
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function activeLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtMoney(n) {
  return '$' + Number(n || 0).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtPct(n) {
  return Number(n || 0).toFixed(2) + '%';
}

function syncFormControls() {
  for (const btn of document.querySelectorAll('[data-prov]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.prov === state.province));
  }
  for (const btn of document.querySelectorAll('[data-year]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.year) === state.year));
  }
  el('currentRent').value = state.currentRent;
  el('proposedRent').value = state.proposedRent;
  el('onOccupancy').value = state.onOccupancy;
  el('onForm').value = state.onForm;
  el('bcTenancy').value = state.bcTenancy;
  el('bcForm').value = state.bcForm;
  el('qcSectionF').value = state.qcSectionF;
  el('qcMaxDisclosed').checked = Boolean(state.qcMaxDisclosed);
  el('qcLeaseTerm').value = state.qcLeaseTerm;
  el('noticeDate').value = state.noticeDate;
  el('effectiveDate').value = state.effectiveDate;
  el('lastIncreaseDate').value = state.lastIncreaseDate;

  el('onFields').hidden = state.province !== 'ON';
  el('bcFields').hidden = state.province !== 'BC';
  el('qcFields').hidden = state.province !== 'QC';
  el('qcDisclosedWrap').hidden = !(state.province === 'QC' && state.qcSectionF === 'section_f');
  el('lastIncreaseWrap').hidden = state.province === 'QC';
}

let lastEvaluation = null;

function renderEvaluation() {
  const code = activeLang();
  const t = messages[code];
  const res = evaluateRentCheck({
    province: state.province,
    year: state.year,
    currentRent: state.currentRent,
    proposedRent: state.proposedRent,
    onOccupancy: state.onOccupancy,
    onForm: state.onForm,
    bcTenancy: state.bcTenancy,
    bcForm: state.bcForm,
    qcSectionF: state.qcSectionF,
    qcMaxRentDisclosed: state.qcMaxDisclosed,
    qcLeaseTerm: state.qcLeaseTerm,
    noticeDate: state.noticeDate,
    effectiveDate: state.effectiveDate,
    lastIncreaseDate: state.lastIncreaseDate
  });
  lastEvaluation = res;

  // Max guideline quick hint
  el('maxRentHint').textContent = res.validAmounts
    ? `${t.maxRentLabel}: ${fmtMoney(res.maxLegalRent)} (${res.guidelineRate}%)`
    : `${res.guidelineRate}%`;

  // Status badge
  const badge = el('statusBadge');
  badge.className = 'status-pill status-' + res.overallStatus;
  const statusMap = {
    pass: t.statusPass,
    fail: t.statusFail,
    caution: t.statusCaution,
    exempt: t.statusExempt,
    pending: t.statusPending
  };
  badge.textContent = statusMap[res.overallStatus] || t.statusPending;

  // Metrics
  if (res.validAmounts) {
    const sign = res.increaseDollar >= 0 ? '+' : '-';
    const absD = Math.abs(res.increaseDollar);
    const absP = Math.abs(res.increasePct);
    el('metricProposedVal').textContent = `${sign}${fmtMoney(absD)} (${sign}${fmtPct(absP)})`;
  } else {
    el('metricProposedVal').textContent = '—';
  }
  el('metricGuidelineVal').textContent = res.validAmounts
    ? `${res.guidelineRate}% · ${fmtMoney(res.maxLegalRent)}`
    : `${res.guidelineRate}%`;

  if (res.noticeLeadDays !== null) {
    el('metricLeadVal').textContent = `${res.noticeLeadDays} ${t.daysUnit}`;
  } else {
    el('metricLeadVal').textContent = '—';
  }

  if (res.province === 'QC' && res.qcWindowStart && res.qcWindowEnd) {
    el('metricDeadlineVal').textContent = `${res.qcWindowStart} → ${res.qcWindowEnd}`;
  } else if (res.latestValidNoticeDate) {
    el('metricDeadlineVal').textContent = res.latestValidNoticeDate;
  } else {
    el('metricDeadlineVal').textContent = '—';
  }

  // Cap & exemption narrative
  const capParts = [];
  if (!res.validAmounts) {
    capParts.push(t.statusPending);
  } else if (res.capStatus === 'no_increase') {
    capParts.push(t.noIncreaseNote);
  } else if (res.exemptionReasonCode === 'on_post2018') {
    capParts.push(t.onExemptNote);
  } else if (res.exemptionReasonCode === 'on_other_exempt') {
    capParts.push(t.onOtherExemptNote);
  } else if (res.exemptionReasonCode === 'bc_exempt') {
    capParts.push(t.bcExemptNote);
  } else if (res.exemptionReasonCode === 'qc_section_f') {
    capParts.push(t.qcSectionFNote);
  } else if (res.exemptionReasonCode === 'qc_section_f_undisclosed') {
    capParts.push(t.qcSectionFUndisclosed);
  } else if (res.province === 'ON') {
    capParts.push(res.capStatus === 'pass' ? t.onCapPass : t.onCapFail);
  } else if (res.province === 'BC') {
    capParts.push(res.capStatus === 'pass' ? t.bcCapPass : t.bcCapFail);
  } else if (res.province === 'QC') {
    capParts.push(res.capStatus === 'pass' ? t.qcCapPass : t.qcCapReview);
    const gNote = code === 'fr' ? res.guidelineNoteFr : res.guidelineNoteEn;
    if (gNote) capParts.push(gNote);
  }
  if (res.validAmounts && res.overageDollar > 0 && !res.isExempt) {
    capParts.push(`${t.overageLabel} ${fmtMoney(res.overageDollar)}.`);
  }
  el('capDetail').textContent = capParts.join(' ');

  // Notice & timing narrative
  const noticeParts = [];
  if (!res.formValid) {
    noticeParts.push(res.province === 'ON' ? t.formInvalidOn : t.formInvalidBc);
  }
  if (res.province === 'ON') {
    if (res.noticeStatus === 'pass') noticeParts.push(t.onNoticeOk);
    else if (res.noticeStatus === 'fail') noticeParts.push(t.onNoticeShort);
    if (res.latestValidNoticeDate) noticeParts.push(`${t.latestNoticePrefix} ${res.latestValidNoticeDate}.`);
    if (res.noticeStatus === 'fail' && res.earliestLawfulEffectiveDate) {
      noticeParts.push(`${t.earliestEffectivePrefix} ${res.earliestLawfulEffectiveDate}.`);
    }
  } else if (res.province === 'BC') {
    if (res.noticeStatus === 'pass') noticeParts.push(t.bcNoticeOk);
    else if (res.noticeStatus === 'delayed') noticeParts.push(t.bcDelayedNote);
    if (res.latestValidNoticeDate) noticeParts.push(`${t.latestNoticePrefix} ${res.latestValidNoticeDate}.`);
    if (res.noticeStatus === 'delayed' && res.earliestLawfulEffectiveDate) {
      noticeParts.push(`${t.earliestEffectivePrefix} ${res.earliestLawfulEffectiveDate}.`);
    }
  } else if (res.province === 'QC') {
    if (res.noticeStatus === 'pass') noticeParts.push(t.qcWindowOk);
    else if (res.noticeStatus === 'early') noticeParts.push(t.qcEarlyNote);
    else if (res.noticeStatus === 'fail') noticeParts.push(t.qcLateNote);
    if (res.qcWindowStart && res.qcWindowEnd) {
      noticeParts.push(`${t.qcWindowPrefix} ${res.qcWindowStart} – ${res.qcWindowEnd}.`);
    }
    if (res.qcTenantReplyDeadline) {
      noticeParts.push(`${t.qcReplyPrefix} ${res.qcTenantReplyDeadline}.`);
    }
  }
  el('noticeDetail').textContent = noticeParts.join(' ');

  const intervalEl = el('intervalDetail');
  if (res.intervalStatus === 'fail') {
    intervalEl.hidden = false;
    intervalEl.textContent = `${t.intervalWarning} ${res.earliestNextIncreaseDate}.`;
  } else if (res.intervalStatus === 'pass') {
    intervalEl.hidden = false;
    intervalEl.textContent = t.intervalOk;
  } else {
    intervalEl.hidden = true;
    intervalEl.textContent = '';
  }

  // Next steps
  const steps = [];
  if (res.capStatus === 'fail') steps.push(t.stepTenantCap);
  if (res.province === 'QC' && !res.isExempt && res.validAmounts && res.increaseDollar > 0) {
    steps.push(t.stepTenantQc);
  }
  if (!res.formValid || res.noticeStatus === 'fail' || res.noticeStatus === 'early' || res.noticeStatus === 'delayed' || res.intervalStatus === 'fail') {
    steps.push(t.stepLandlordNotice);
  }
  steps.push(t.stepAllGood);

  const list = el('nextStepsList');
  list.replaceChildren();
  for (const s of steps) {
    const li = document.createElement('li');
    li.textContent = s;
    list.append(li);
  }
}

function translate() {
  const code = activeLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const val = t[node.dataset.text];
    if (val !== undefined) node.textContent = val;
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ca-rent-increase', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderEvaluation();
}

function buildShareUrl() {
  const params = new URLSearchParams({
    prov: state.province,
    yr: String(state.year),
    cur: state.currentRent || '0',
    prop: state.proposedRent || '0',
    occ: state.onOccupancy,
    onf: state.onForm,
    bct: state.bcTenancy,
    bcf: state.bcForm,
    qcf: state.qcSectionF,
    qcd: state.qcMaxDisclosed ? '1' : '0',
    qct: state.qcLeaseTerm
  });
  if (state.noticeDate) params.set('nd', state.noticeDate);
  if (state.effectiveDate) params.set('ed', state.effectiveDate);
  if (state.lastIncreaseDate && state.province !== 'QC') params.set('ld', state.lastIncreaseDate);
  const base = location.protocol === 'file:' ? 'https://peterkuo.github.io/ca-rent-increase/' : location.origin + location.pathname;
  return `${base}#${params.toString()}`;
}

function buildSummaryText() {
  const code = activeLang();
  const t = messages[code];
  const r = lastEvaluation || evaluateRentCheck(state);
  const lines = [
    `${t.appName} (${r.province} · ${r.year})`,
    `${t.metricProposed}: ${fmtMoney(r.currentRent)} -> ${fmtMoney(r.proposedRent)} (${r.increaseDollar >= 0 ? '+' : '-'}${fmtMoney(Math.abs(r.increaseDollar))}, ${r.increasePct.toFixed(2)}%)`,
    `${t.metricGuideline}: ${r.guidelineRate}% (${t.maxRentLabel}: ${fmtMoney(r.maxLegalRent)})`,
    `${t.verdictTitle}: ${el('statusBadge').textContent}`,
    el('capDetail').textContent,
    el('noticeDetail').textContent,
    `— ${t.disclaimerTitle} (${r.province === 'ON' ? r.statuteEn : r.province === 'BC' ? r.statuteEn : r.statuteFr})`
  ];
  return lines.filter(Boolean).join('\n');
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function updateAndRender(patch) {
  state = sanitizeState({ ...state, ...patch });
  syncFormControls();
  persistState();
  renderEvaluation();
}

// Wire controls
for (const id of ['provON', 'provBC', 'provQC']) {
  const btn = el(id);
  btn.onclick = () => updateAndRender({ province: btn.dataset.prov });
}
for (const id of ['yr2025', 'yr2026', 'yr2027']) {
  const btn = el(id);
  btn.onclick = () => updateAndRender({ year: Number(btn.dataset.year) });
}
el('currentRent').oninput = e => updateAndRender({ currentRent: e.target.value });
el('proposedRent').oninput = e => updateAndRender({ proposedRent: e.target.value });
el('onOccupancy').onchange = e => updateAndRender({ onOccupancy: e.target.value });
el('onForm').onchange = e => updateAndRender({ onForm: e.target.value });
el('bcTenancy').onchange = e => updateAndRender({ bcTenancy: e.target.value });
el('bcForm').onchange = e => updateAndRender({ bcForm: e.target.value });
el('qcSectionF').onchange = e => updateAndRender({ qcSectionF: e.target.value });
el('qcMaxDisclosed').onchange = e => updateAndRender({ qcMaxDisclosed: e.target.checked });
el('qcLeaseTerm').onchange = e => updateAndRender({ qcLeaseTerm: e.target.value });
el('noticeDate').onchange = e => updateAndRender({ noticeDate: e.target.value });
el('effectiveDate').onchange = e => updateAndRender({ effectiveDate: e.target.value });
el('lastIncreaseDate').onchange = e => updateAndRender({ lastIncreaseDate: e.target.value });

el('fillMax').onclick = () => {
  const cur = Number(state.currentRent);
  if (!Number.isFinite(cur) || cur <= 0) return;
  const rate = PROVINCE_RULES[state.province].guidelines[state.year].rate;
  const maxRent = maxAllowableRent(cur, rate, state.province);
  updateAndRender({ proposedRent: maxRent.toFixed(2) });
};

el('presetOnCtrl').onclick = () => updateAndRender(PRESETS.onCtrl);
el('presetOnExempt').onclick = () => updateAndRender(PRESETS.onExempt);
el('presetBc').onclick = () => updateAndRender(PRESETS.bc);
el('presetQc').onclick = () => updateAndRender(PRESETS.qc);

el('reset').onclick = () => {
  const t = messages[activeLang()];
  undoSnapshot = { ...state };
  state = { ...DEFAULT_STATE, currentRent: '', proposedRent: '', noticeDate: '', effectiveDate: '', lastIncreaseDate: '' };
  syncFormControls();
  persistState();
  renderEvaluation();
  showToast(t.resetToast, 4000, () => {
    if (undoSnapshot) {
      updateAndRender(undoSnapshot);
      undoSnapshot = null;
    }
  });
};

el('copySummary').onclick = async () => {
  const t = messages[activeLang()];
  const ok = await copyTextSafe(buildSummaryText());
  if (ok) showToast(t.copiedToast);
};

el('shareLink').onclick = async () => {
  const t = messages[activeLang()];
  const url = buildShareUrl();
  const summary = buildSummaryText();
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.appName, text: summary, url });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  const ok = await copyTextSafe(url);
  if (ok) showToast(t.sharedToast);
};

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
document.addEventListener('keydown', e => {
  if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
    if (!dialog.open) dialog.showModal();
  }
});

syncFormControls();
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
