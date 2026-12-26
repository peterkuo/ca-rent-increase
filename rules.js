'use strict';

// Provincial residential rent increase guidelines, exemptions, and notice rules (CA).
// Sources: Ontario RTA/LTB (ontario.ca), BC RTA/RTB (gov.bc.ca), Quebec CCQ/TAL (tal.gouv.qc.ca).
const PROVINCE_RULES = {
  ON: {
    code: 'ON',
    nameEn: 'Ontario',
    nameFr: 'Ontario',
    statuteEn: 'Residential Tenancies Act (LTB)',
    statuteFr: 'Loi sur la location à usage d’habitation (TAL / LTB)',
    formRequired: 'Form N1',
    noticeDays: 90,
    minIntervalMonths: 12,
    guidelines: {
      2025: { rate: 2.5, official: true },
      2026: { rate: 2.1, official: true },
      2027: { rate: 1.9, official: true }
    }
  },
  BC: {
    code: 'BC',
    nameEn: 'British Columbia',
    nameFr: 'Colombie-Britannique',
    statuteEn: 'Residential Tenancy Act (RTB)',
    statuteFr: 'Residential Tenancy Act (RTB)',
    formRequired: 'Form RTB-7',
    noticeFullMonths: 3,
    minIntervalMonths: 12,
    guidelines: {
      2025: { rate: 3.0, official: true },
      2026: { rate: 2.3, official: true },
      2027: { rate: 2.2, official: true }
    }
  },
  QC: {
    code: 'QC',
    nameEn: 'Quebec',
    nameFr: 'Québec',
    statuteEn: 'Civil Code of Québec (TAL)',
    statuteFr: 'Code civil du Québec (TAL)',
    formRequired: 'Written lease modification notice',
    guidelines: {
      2025: { rate: 5.9, official: true, noteEn: 'TAL 2025 baseline projection (unheated)', noteFr: 'Indice de base TAL 2025 (non chauffé)' },
      2026: { rate: 3.1, official: true, noteEn: 'TAL 2026 base index (effective Apr 2, 2026+)', noteFr: 'Indice de base TAL 2026 (dès le 2 avril 2026)' },
      2027: { rate: 3.1, official: false, noteEn: '2027 TAL index pending (using 2026 3.1% reference)', noteFr: 'Indice TAL 2027 à venir (référence 2026 de 3,1 %)' }
    }
  }
};

function parseIsoDate(str) {
  if (typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y, m: mo, d, ms: dt.getTime() };
}

function daysInMonthUtc(year, month1to12) {
  return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
}

function formatUtcDate(ms) {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysUtc(ms, days) {
  return ms + days * 86_400_000;
}

function addMonthsUtc(parts, deltaMonths) {
  const totalMonths = parts.y * 12 + (parts.m - 1) + deltaMonths;
  const y = Math.floor(totalMonths / 12);
  const m = (totalMonths % 12 + 12) % 12 + 1;
  const d = Math.min(parts.d, daysInMonthUtc(y, m));
  return { y, m, d, ms: Date.UTC(y, m - 1, d) };
}

function diffDaysUtc(laterMs, earlierMs) {
  return Math.round((laterMs - earlierMs) / 86_400_000);
}

// BC RTA s.42: 3 full calendar months prior to effective date (e.g. July 1 -> March 31).
function bcLatestReceiptDate(effectiveParts) {
  const threeMonthsPrior = addMonthsUtc(effectiveParts, -3);
  return addDaysUtc(threeMonthsPrior.ms, -1);
}

// BC RTA s.42(4): If notice is received late, compute earliest lawful effective date on same rent day.
function bcEarliestLawfulEffectiveDate(noticeParts, rentDay) {
  for (let offset = 3; offset <= 6; offset++) {
    const candidateBase = addMonthsUtc({ y: noticeParts.y, m: noticeParts.m, d: 1 }, offset);
    const d = Math.min(rentDay, daysInMonthUtc(candidateBase.y, candidateBase.m));
    const candidate = { y: candidateBase.y, m: candidateBase.m, d, ms: Date.UTC(candidateBase.y, candidateBase.m - 1, d) };
    const latestReceipt = bcLatestReceiptDate(candidate);
    if (noticeParts.ms <= latestReceipt) {
      return candidate.ms;
    }
  }
  return addMonthsUtc(noticeParts, 4).ms;
}

function roundCents(val) {
  return Math.round(val * 100) / 100;
}

// Floor to whole cents so BC max rent never exceeds the statutory percentage cap.
function maxAllowableRent(currentRent, ratePct, province) {
  const raw = currentRent * (1 + ratePct / 100);
  if (province === 'BC') return Math.floor(raw * 100 + 1e-9) / 100;
  return roundCents(raw);
}

function evaluateRentCheck(rawInput) {
  const input = rawInput || {};
  const province = Object.hasOwn(PROVINCE_RULES, input.province) ? input.province : 'ON';
  const rules = PROVINCE_RULES[province];
  const year = [2025, 2026, 2027].includes(Number(input.year)) ? Number(input.year) : 2026;
  const gInfo = rules.guidelines[year];

  const currentRent = Number(input.currentRent);
  const proposedRent = Number(input.proposedRent);
  const validAmounts = Number.isFinite(currentRent) && currentRent > 0 && Number.isFinite(proposedRent) && proposedRent >= 0;

  const increaseDollar = validAmounts ? roundCents(proposedRent - currentRent) : 0;
  const increasePct = validAmounts ? roundCents(((proposedRent - currentRent) / currentRent) * 10000) / 10000 : 0;
  const maxLegalRent = validAmounts ? maxAllowableRent(currentRent, gInfo.rate, province) : 0;
  const overageDollar = validAmounts ? roundCents(proposedRent - maxLegalRent) : 0;

  const noticeParts = parseIsoDate(input.noticeDate);
  const effectiveParts = parseIsoDate(input.effectiveDate);
  const lastParts = parseIsoDate(input.lastIncreaseDate);

  // Exemption check
  let isExempt = false;
  let exemptionReasonCode = 'none';
  if (province === 'ON') {
    if (input.onOccupancy === 'post2018') {
      isExempt = true;
      exemptionReasonCode = 'on_post2018';
    } else if (input.onOccupancy === 'other_exempt') {
      isExempt = true;
      exemptionReasonCode = 'on_other_exempt';
    }
  } else if (province === 'BC') {
    if (input.bcTenancy === 'exempt') {
      isExempt = true;
      exemptionReasonCode = 'bc_exempt';
    }
  } else if (province === 'QC') {
    if (input.qcSectionF === 'section_f') {
      isExempt = true;
      exemptionReasonCode = input.qcMaxRentDisclosed === false ? 'qc_section_f_undisclosed' : 'qc_section_f';
    }
  }

  // Cap check
  let capStatus = 'pending';
  if (validAmounts) {
    if (increaseDollar <= 0) {
      capStatus = 'no_increase';
    } else if (isExempt) {
      capStatus = exemptionReasonCode === 'qc_section_f_undisclosed' ? 'review' : 'exempt';
    } else if (province === 'QC') {
      capStatus = proposedRent <= maxLegalRent ? 'pass' : 'review';
    } else {
      capStatus = proposedRent <= maxLegalRent ? 'pass' : 'fail';
    }
  }

  // Form check
  let formValid = true;
  if (province === 'ON' && input.onForm === 'informal') formValid = false;
  if (province === 'BC' && input.bcForm === 'informal') formValid = false;

  // Notice timing check
  let noticeStatus = 'pending';
  let noticeLeadDays = null;
  let latestValidNoticeDate = null;
  let earliestLawfulEffectiveDate = null;
  let qcWindowStart = null;
  let qcWindowEnd = null;
  let qcTenantReplyDeadline = null;

  if (noticeParts && effectiveParts) {
    noticeLeadDays = diffDaysUtc(effectiveParts.ms, noticeParts.ms);
    if (province === 'ON') {
      latestValidNoticeDate = formatUtcDate(addDaysUtc(effectiveParts.ms, -90));
      earliestLawfulEffectiveDate = formatUtcDate(addDaysUtc(noticeParts.ms, 90));
      noticeStatus = noticeLeadDays >= 90 ? 'pass' : 'fail';
    } else if (province === 'BC') {
      const latestMs = bcLatestReceiptDate(effectiveParts);
      latestValidNoticeDate = formatUtcDate(latestMs);
      earliestLawfulEffectiveDate = formatUtcDate(bcEarliestLawfulEffectiveDate(noticeParts, effectiveParts.d));
      noticeStatus = noticeParts.ms <= latestMs ? 'pass' : 'delayed';
    } else if (province === 'QC') {
      // QC notice period is counted backward from lease end (day before renewal/effective date, or same anchor).
      const leaseTerm = input.qcLeaseTerm === 'under_12' ? 'under_12' : '12_plus';
      const minMo = leaseTerm === 'under_12' ? 1 : 3;
      const maxMo = leaseTerm === 'under_12' ? 2 : 6;
      const winStart = addMonthsUtc(effectiveParts, -maxMo);
      const winEnd = addMonthsUtc(effectiveParts, -minMo);
      qcWindowStart = formatUtcDate(winStart.ms);
      qcWindowEnd = formatUtcDate(winEnd.ms);
      latestValidNoticeDate = qcWindowEnd;
      qcTenantReplyDeadline = formatUtcDate(addMonthsUtc(noticeParts, 1).ms);
      if (noticeParts.ms >= winStart.ms && noticeParts.ms <= winEnd.ms) {
        noticeStatus = 'pass';
      } else if (noticeParts.ms < winStart.ms) {
        noticeStatus = 'early';
      } else {
        noticeStatus = 'fail';
      }
    }
  } else if (effectiveParts) {
    if (province === 'ON') {
      latestValidNoticeDate = formatUtcDate(addDaysUtc(effectiveParts.ms, -90));
    } else if (province === 'BC') {
      latestValidNoticeDate = formatUtcDate(bcLatestReceiptDate(effectiveParts));
    } else if (province === 'QC') {
      const leaseTerm = input.qcLeaseTerm === 'under_12' ? 'under_12' : '12_plus';
      qcWindowStart = formatUtcDate(addMonthsUtc(effectiveParts, leaseTerm === 'under_12' ? -2 : -6).ms);
      qcWindowEnd = formatUtcDate(addMonthsUtc(effectiveParts, leaseTerm === 'under_12' ? -1 : -3).ms);
      latestValidNoticeDate = qcWindowEnd;
    }
  }

  // 12-month interval check (ON & BC)
  let intervalStatus = 'na';
  let earliestNextIncreaseDate = null;
  if ((province === 'ON' || province === 'BC') && lastParts && effectiveParts) {
    const minEligible = addMonthsUtc(lastParts, 12);
    earliestNextIncreaseDate = formatUtcDate(minEligible.ms);
    intervalStatus = effectiveParts.ms >= minEligible.ms ? 'pass' : 'fail';
  }

  // Overall verdict
  let overallStatus = 'pending';
  if (validAmounts) {
    if (capStatus === 'fail' || noticeStatus === 'fail' || noticeStatus === 'early' || !formValid || intervalStatus === 'fail') {
      overallStatus = 'fail';
    } else if (noticeStatus === 'delayed' || capStatus === 'review') {
      overallStatus = 'caution';
    } else if (capStatus === 'exempt') {
      overallStatus = noticeStatus === 'pending' ? 'exempt' : 'exempt';
    } else if (noticeStatus === 'pass' || noticeStatus === 'pending') {
      overallStatus = 'pass';
    }
  }

  return {
    province,
    year,
    guidelineRate: gInfo.rate,
    guidelineOfficial: gInfo.official,
    guidelineNoteEn: gInfo.noteEn || '',
    guidelineNoteFr: gInfo.noteFr || '',
    formRequired: rules.formRequired,
    statuteEn: rules.statuteEn,
    statuteFr: rules.statuteFr,
    validAmounts,
    currentRent: validAmounts ? roundCents(currentRent) : 0,
    proposedRent: validAmounts ? roundCents(proposedRent) : 0,
    increaseDollar,
    increasePct,
    maxLegalRent,
    overageDollar,
    isExempt,
    exemptionReasonCode,
    capStatus,
    formValid,
    noticeStatus,
    noticeLeadDays,
    latestValidNoticeDate,
    earliestLawfulEffectiveDate,
    qcWindowStart,
    qcWindowEnd,
    qcTenantReplyDeadline,
    intervalStatus,
    earliestNextIncreaseDate,
    overallStatus
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    PROVINCE_RULES,
    parseIsoDate,
    formatUtcDate,
    maxAllowableRent,
    bcLatestReceiptDate,
    bcEarliestLawfulEffectiveDate,
    evaluateRentCheck
  };
}
