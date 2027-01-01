'use strict';

// Swedish Skatteverket ROT & RUT tax deduction adapter backed by calculator-kit deterministic DAG engine.
// All monetary calculations run in exact BigInt öre (1 SEK = 100 öre) inside calc-kit.js + calc-descriptor.js.
// Date checks use UTC strict ISO parsing from CalculatorKit so rate-window checks are immune to DST shifts.

const _kit = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
  ? require('./calc-kit.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorKit : null);
const _descriptor = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
  ? require('./calc-descriptor.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorDescriptor : null);

if (!_kit || !_descriptor) {
  throw new Error('Missing CalculatorKit runtime or CalculatorDescriptor for se-rot-rut');
}

const _engine = _kit.createCalculatorEngine(_descriptor);

const LAW_META = Object.freeze({
  region: _descriptor.LAW_META.region,
  taxYear: _descriptor.LAW_META.taxYear,
  effectiveFrom: '2025-01-01',
  reviewDue: _descriptor.LAW_META.reviewDue,
  authority: _descriptor.LAW_META.authority,
  officialUrl: _descriptor.LAW_META.officialUrl
});

const ORE_PER_SEK = 100;
const ROT_RATE_STANDARD = 30;
const ROT_RATE_TEMP_2025 = 50;
const RUT_RATE = 50;
const ROT_CAP_SEK = 50_000;
const COMBINED_CAP_SEK = 75_000;
const VAT_RATE_PCT = 25;
const MAX_SEK = 10_000_000;
const MAX_PRIOR_SEK = 200_000;

function parseIsoDateUtc(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const parsed = _kit.parseStrictIsoDate(dateStr);
  if (parsed.status !== 'ok') return null;
  return Date.UTC(parsed.value.year, parsed.value.month - 1, parsed.value.day);
}

function isTempRot50Date(dateStr) {
  const ts = parseIsoDateUtc(dateStr);
  if (ts === null) return false;
  const start = Date.UTC(2025, 4, 12); // 2025-05-12
  const end = Date.UTC(2025, 11, 31);  // 2025-12-31
  return ts >= start && ts <= end;
}

function isLawReviewDue(nowMs = Date.now()) {
  const dueTs = parseIsoDateUtc(LAW_META.reviewDue);
  if (dueTs === null) return false;
  return Number.isFinite(nowMs) && nowMs >= dueTs;
}

function parseAmountInput(raw, max = MAX_SEK) {
  // Preserve strict zero-ambiguity validation: reject signs, ambiguous "1,250", bad groups, or overflow.
  const text = String(raw ?? '').trim().replace(/^(?:SEK|kr)\s*|\s*(?:SEK|kr)$/i, '')
    .replace(/[\u00a0\u202f]/g, ' ');
  if (!text) return null;
  const maxOre = BigInt(Math.round(max * ORE_PER_SEK));
  const useEnDot = /^[0-9]{1,3}(?:,[0-9]{3})+\.[0-9]{1,2}$/.test(text)
    || /^(?:[0-9]+|[0-9]{1,3}(?: [0-9]{3})+)\.[0-9]{1,2}$/.test(text);
  const useSvComma = /^[0-9]{1,3}(?:\.[0-9]{3})+,[0-9]{1,2}$/.test(text)
    || /^(?:[0-9]+|[0-9]{1,3}(?: [0-9]{3})+)(?:,[0-9]{1,2})?$/.test(text);
  if (!useEnDot && !useSvComma) return null;
  const opts = useEnDot
    ? { digits: 2, decimal: '.', group: ',', allowGrouping: true, allowSpaceGrouping: true, signed: false, min: 0n, max: maxOre }
    : { digits: 2, decimal: ',', group: '.', allowGrouping: true, allowSpaceGrouping: true, signed: false, min: 0n, max: maxOre };
  const parsed = _kit.parseStrictInputNumber(text, opts);
  if (parsed.status !== 'ok') return null;
  return _kit.toSafeIntegerOrThrow(parsed.value) / ORE_PER_SEK;
}

function clampSekToOre(val, fallbackSek = 0, maxSek = MAX_SEK) {
  const n = Number(val);
  if (!Number.isFinite(n)) {
    return _kit.toSafeIntegerOrThrow(_kit.roundMajorNumberToMinorBigInt(fallbackSek, 2, 'HALF_UP'));
  }
  const clamped = Math.min(maxSek, Math.max(0, n));
  return _kit.toSafeIntegerOrThrow(_kit.roundMajorNumberToMinorBigInt(clamped, 2, 'HALF_UP'));
}

function normalizeConfig(input = {}) {
  const type = input.type === 'rut' ? 'rut' : 'rot';
  const persons = Number(input.persons) === 2 ? 2 : 1;
  const vatMode = input.vatMode === 'excl' ? 'excl' : 'incl';
  const tempRot50 = Boolean(input.tempRot50);
  const labourSek = Number.isFinite(Number(input.labourSek))
    ? Math.min(MAX_SEK, Math.max(0, Number(input.labourSek)))
    : 0;
  const materialSek = Number.isFinite(Number(input.materialSek))
    ? Math.min(MAX_SEK, Math.max(0, Number(input.materialSek)))
    : 0;
  const priorRotSek = Number.isFinite(Number(input.priorRotSek))
    ? Math.min(MAX_PRIOR_SEK, Math.max(0, Number(input.priorRotSek)))
    : 0;
  const priorRutSek = Number.isFinite(Number(input.priorRutSek))
    ? Math.min(MAX_PRIOR_SEK, Math.max(0, Number(input.priorRutSek)))
    : 0;
  const paymentDate = parseIsoDateUtc(input.paymentDate) !== null ? String(input.paymentDate).trim() : '';

  return {
    type,
    persons,
    vatMode,
    tempRot50,
    labourSek,
    materialSek,
    priorRotSek,
    priorRutSek,
    paymentDate
  };
}

function resolveEvalDateForKit(paymentDate) {
  if (!paymentDate) return '2026-01-01';
  const ts = parseIsoDateUtc(paymentDate);
  if (ts === null) return '2026-01-01';
  // RuleSets cover 2025-01-01 through 2026-12-31. Dates past reviewDue keep calculating on latest enacted rules while UI shows reviewDue banner.
  if (ts >= Date.UTC(2025, 0, 1) && ts < Date.UTC(2027, 0, 1)) return paymentDate;
  return '2026-01-01';
}

function calculateRotRut(input = {}) {
  const cfg = normalizeConfig(input);
  const labourInputOre = clampSekToOre(cfg.labourSek, 0, MAX_SEK);
  const materialInputOre = clampSekToOre(cfg.materialSek, 0, MAX_SEK);
  const priorRotInputOre = clampSekToOre(cfg.priorRotSek, 0, MAX_PRIOR_SEK);
  const priorRutInputOre = clampSekToOre(cfg.priorRutSek, 0, MAX_PRIOR_SEK);

  const evalRes = _engine.evaluate({
    type: cfg.type,
    persons: String(cfg.persons),
    vatMode: cfg.vatMode,
    tempRot50: cfg.tempRot50,
    labourSek: _kit.formatMinorToDecimalString(BigInt(labourInputOre), 2, ','),
    materialSek: _kit.formatMinorToDecimalString(BigInt(materialInputOre), 2, ','),
    priorRotSek: _kit.formatMinorToDecimalString(BigInt(priorRotInputOre), 2, ','),
    priorRutSek: _kit.formatMinorToDecimalString(BigInt(priorRutInputOre), 2, ',')
  }, {
    evaluationDate: resolveEvalDateForKit(cfg.paymentDate)
  });

  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    throw new Error('calculator-kit evaluation failed: ' + (evalRes.reason || evalRes.status));
  }

  const out = evalRes.snapshot.outputs;
  const num = key => _kit.toSafeIntegerOrThrow(out[key]);
  const deductionOre = num('deductionOre');
  const p1ShareOre = num('p1ShareOre');
  const p2ShareOre = num('p2ShareOre');

  return {
    config: cfg,
    ratePct: num('ratePct'),
    labourExclOre: num('labourExclOre'),
    labourVatOre: num('labourVatOre'),
    labourInclOre: num('labourInclOre'),
    materialExclOre: num('materialExclOre'),
    materialVatOre: num('materialVatOre'),
    materialInclOre: num('materialInclOre'),
    grossExclVatOre: num('grossExclVatOre'),
    totalVatOre: num('totalVatOre'),
    grossTotalOre: num('grossTotalOre'),
    rawDeductionOre: num('rawDeductionOre'),
    deductionOre,
    skatteverketPaysOre: deductionOre,
    customerPaysOre: num('customerPaysOre'),
    capLimited: Boolean(out.capLimited),
    capShortfallOre: num('capShortfallOre'),
    limitReason: String(out.limitReason),
    maxRotCapOre: num('maxRotCapOre'),
    maxCombinedCapOre: num('maxCombinedCapOre'),
    priorRotOre: num('priorRotOre'),
    priorRutOre: num('priorRutOre'),
    priorCombinedOre: num('priorCombinedOre'),
    remainingCombinedBeforeOre: num('remainingCombinedBeforeOre'),
    remainingRotBeforeOre: num('remainingRotBeforeOre'),
    afterRotUsedOre: num('afterRotUsedOre'),
    afterRutUsedOre: num('afterRutUsedOre'),
    afterCombinedUsedOre: num('afterCombinedUsedOre'),
    remainingCombinedAfterOre: num('remainingCombinedAfterOre'),
    remainingRotAfterOre: num('remainingRotAfterOre'),
    personSharesOre: cfg.persons === 2 ? [p1ShareOre, p2ShareOre] : [p1ShareOre]
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    ORE_PER_SEK,
    ROT_RATE_STANDARD,
    ROT_RATE_TEMP_2025,
    RUT_RATE,
    ROT_CAP_SEK,
    COMBINED_CAP_SEK,
    VAT_RATE_PCT,
    MAX_SEK,
    MAX_PRIOR_SEK,
    parseIsoDateUtc,
    isTempRot50Date,
    isLawReviewDue,
    parseAmountInput,
    clampSekToOre,
    normalizeConfig,
    calculateRotRut
  };
}
