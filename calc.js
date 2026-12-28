'use strict';

// Swedish Skatteverket ROT & RUT tax deduction calculation engine.
// All monetary calculations run in integer öre (1 SEK = 100 öre) to eliminate floating-point drift.
// Date comparisons use Date.UTC() so calendar-year & rate-window checks are immune to DST shifts.

const LAW_META = Object.freeze({
  region: 'SE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Skatteverket',
  officialUrl: 'https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete.4.2e56d4ba1202f95012080002966.html'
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
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const ts = Date.UTC(year, month - 1, day);
  const d = new Date(ts);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return ts;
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
  // A sign or an ambiguous grouping must never be dropped from the amount.
  const text = String(raw ?? '').trim().replace(/^(?:SEK|kr)\s*|\s*(?:SEK|kr)$/i, '')
    .replace(/[\u00a0\u202f]/g, ' ');
  const match = /^([0-9]+|[0-9]{1,3}(?: [0-9]{3})+)(?:[,.]([0-9]{1,2}))?$/.exec(text)
    || /^([0-9]{1,3}(?:,[0-9]{3})+)[.]([0-9]{1,2})$/.exec(text)
    || /^([0-9]{1,3}(?:[.][0-9]{3})+),([0-9]{1,2})$/.exec(text);
  if (!match) return null;
  const ore = Number(match[1].replace(/[ ,.]/g, '')) * 100 + Number((match[2] || '').padEnd(2,'0'));
  return ore <= max * 100 ? ore / 100 : null;
}

function clampSekToOre(val, fallbackSek = 0, maxSek = MAX_SEK) {
  const n = Number(val);
  if (!Number.isFinite(n)) return Math.round(fallbackSek * ORE_PER_SEK);
  const clamped = Math.min(maxSek, Math.max(0, n));
  return Math.round(clamped * ORE_PER_SEK);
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

function toInclVatOre(inputOre, vatMode) {
  if (vatMode !== 'excl') {
    const preVatOre = Math.round((inputOre * 100) / (100 + VAT_RATE_PCT));
    return {
      exclOre: preVatOre,
      vatOre: inputOre - preVatOre,
      inclOre: inputOre
    };
  }
  const vatOre = Math.round((inputOre * VAT_RATE_PCT) / 100);
  return {
    exclOre: inputOre,
    vatOre,
    inclOre: inputOre + vatOre
  };
}

function calculateRotRut(input = {}) {
  const cfg = normalizeConfig(input);
  const labourInputOre = clampSekToOre(cfg.labourSek, 0, MAX_SEK);
  const materialInputOre = clampSekToOre(cfg.materialSek, 0, MAX_SEK);
  const priorRotOre = clampSekToOre(cfg.priorRotSek, 0, MAX_PRIOR_SEK);
  const priorRutOre = clampSekToOre(cfg.priorRutSek, 0, MAX_PRIOR_SEK);

  const labourParts = toInclVatOre(labourInputOre, cfg.vatMode);
  const materialParts = toInclVatOre(materialInputOre, cfg.vatMode);

  const labourInclOre = labourParts.inclOre;
  const materialInclOre = materialParts.inclOre;
  const grossExclVatOre = labourParts.exclOre + materialParts.exclOre;
  const totalVatOre = labourParts.vatOre + materialParts.vatOre;
  const grossTotalOre = labourInclOre + materialInclOre;

  const ratePct = cfg.type === 'rut'
    ? RUT_RATE
    : (cfg.tempRot50 ? ROT_RATE_TEMP_2025 : ROT_RATE_STANDARD);

  const rawDeductionOre = Math.round((labourInclOre * ratePct) / 100);

  const maxRotCapOre = cfg.persons * ROT_CAP_SEK * ORE_PER_SEK;
  const maxCombinedCapOre = cfg.persons * COMBINED_CAP_SEK * ORE_PER_SEK;

  const priorCombinedOre = priorRotOre + priorRutOre;
  const remainingCombinedBeforeOre = Math.max(0, maxCombinedCapOre - priorCombinedOre);
  const remainingRotBeforeOre = Math.max(0, maxRotCapOre - priorRotOre);

  const availableCapOre = cfg.type === 'rot'
    ? Math.min(remainingCombinedBeforeOre, remainingRotBeforeOre)
    : remainingCombinedBeforeOre;

  const deductionOre = Math.min(rawDeductionOre, availableCapOre);
  const customerPaysOre = grossTotalOre - deductionOre;
  const capLimited = rawDeductionOre > availableCapOre;
  const capShortfallOre = rawDeductionOre - deductionOre;

  let limitReason = 'none';
  if (capLimited) {
    if (cfg.type === 'rot') {
      const hitRot = remainingRotBeforeOre < rawDeductionOre;
      const hitCombined = remainingCombinedBeforeOre < rawDeductionOre;
      if (hitRot && hitCombined) {
        limitReason = remainingRotBeforeOre <= remainingCombinedBeforeOre ? 'rot_subcap' : 'combined_cap';
      } else if (hitRot) {
        limitReason = 'rot_subcap';
      } else {
        limitReason = 'combined_cap';
      }
    } else {
      limitReason = 'combined_cap';
    }
  }

  const afterRotUsedOre = priorRotOre + (cfg.type === 'rot' ? deductionOre : 0);
  const afterRutUsedOre = priorRutOre + (cfg.type === 'rut' ? deductionOre : 0);
  const afterCombinedUsedOre = afterRotUsedOre + afterRutUsedOre;

  const remainingCombinedAfterOre = Math.max(0, maxCombinedCapOre - afterCombinedUsedOre);
  const remainingRotAfterOre = Math.max(0, maxRotCapOre - afterRotUsedOre);
  const effectiveRotRemainingAfterOre = Math.min(remainingRotAfterOre, remainingCombinedAfterOre);

  // Split deduction evenly across 1 or 2 applicants with exact remainder conservation.
  const p1ShareOre = cfg.persons === 2 ? Math.floor(deductionOre / 2) : deductionOre;
  const p2ShareOre = cfg.persons === 2 ? deductionOre - p1ShareOre : 0;

  return {
    config: cfg,
    ratePct,
    labourInclOre,
    materialInclOre,
    grossExclVatOre,
    totalVatOre,
    grossTotalOre,
    rawDeductionOre,
    deductionOre,
    skatteverketPaysOre: deductionOre,
    customerPaysOre,
    capLimited,
    capShortfallOre,
    limitReason,
    maxRotCapOre,
    maxCombinedCapOre,
    priorRotOre,
    priorRutOre,
    priorCombinedOre,
    remainingCombinedBeforeOre,
    remainingRotBeforeOre,
    afterRotUsedOre,
    afterRutUsedOre,
    afterCombinedUsedOre,
    remainingCombinedAfterOre,
    remainingRotAfterOre: effectiveRotRemainingAfterOre,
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
