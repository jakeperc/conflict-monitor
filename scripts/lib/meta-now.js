/*
 * The board's canonical "today", derived from data/meta.json (issue #30).
 *
 * `meta.now` is set by hand in the daily plan, and it has gone stale before: from
 * 23 to 28 November 2026 it stayed on 22 November while every run refreshed the
 * content. Everything keyed on it froze: the AAA gas row, escalation_history, the
 * ww3_history point, every staleness check and the page's own date.
 *
 * `base_last_update` ("MM/DD/YYYY · HH:MM TZ") is set on every run and means the same
 * instant: the time of the editorial refresh. So the effective "now" is whichever of
 * the two is later. It is never the wall clock. CI, publish's test step, the evening
 * check and ad-hoc builds all build too, and none of them may move the date without
 * new data (the timestamp follows the data).
 */

const OFFSETS = { EST: '-05:00', EDT: '-04:00', CST: '-06:00', CDT: '-05:00', PST: '-08:00', PDT: '-07:00', UTC: '+00:00', GMT: '+00:00' };
const BLU_RE = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\D+?(\d{1,2}):(\d{2})\s*([A-Za-z]{2,4})?\s*$/;
const pad = (n) => String(n).padStart(2, '0');

// "11/28/2026 · 05:30 EST" -> "2026-11-28T05:30:00-05:00". Null when the format or the
// time zone is unknown: the zone is never guessed.
function parseBaseLastUpdate(s) {
  const m = BLU_RE.exec(typeof s === 'string' ? s : '');
  if (!m) return null;
  const [, mo, d, y, h, mi, tz] = m;
  const off = OFFSETS[String(tz || '').toUpperCase()];
  if (!off) return null;
  if (Number(h) > 23) return null;
  const date = `${y}-${pad(mo)}-${pad(d)}`;
  // Reject impossible dates such as 02/31 (round-trip the calendar date).
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;
  const iso = `${date}T${pad(h)}:${mi}:00${off}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

// The later of meta.now and base_last_update, as an ISO string with its offset
// ('' when neither parses).
function effectiveNow(meta) {
  const raw = meta && typeof meta.now === 'string' ? meta.now : '';
  const rawMs = Date.parse(raw);
  const blu = parseBaseLastUpdate(meta && meta.base_last_update);
  const bluMs = blu ? Date.parse(blu) : NaN;
  if (!Number.isNaN(bluMs) && (Number.isNaN(rawMs) || bluMs > rawMs)) return blu;
  return Number.isNaN(rawMs) ? '' : raw;
}

// "YYYY-MM-DD" in the board's own time zone (the date part of effectiveNow), or ''.
function effectiveDateKey(meta) {
  const n = effectiveNow(meta);
  return /^\d{4}-\d{2}-\d{2}/.test(n) ? n.slice(0, 10) : '';
}

module.exports = { parseBaseLastUpdate, effectiveNow, effectiveDateKey };
