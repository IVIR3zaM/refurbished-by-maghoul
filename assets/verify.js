// Certificate page: verify, then render the signed content in German or English.
// Text only — no HTML injection. Works on refurbished.maghoul.com (/c/<id>), in the
// local studio (/r/c/<id>), on a mirror (certificate.html?id=<id>) and for a file
// the visitor chose on the landing page (<certificate address>#file).
import {
  checkCertificate, checkCredential, publicationState, locateCertificate, qrMatrix, localized, localizedList, hasLanguage,
  certificatePdfPath, ISSUER_HOST, MIRROR_URL, CERT_ID_RE,
} from './certificate.js?v=697afffae2';
import { initI18n, onLanguageChange, t, lang, locale } from './i18n.js?v=383ff509b0';

const $ = (slot) => document.querySelector(`[data-slot="${slot}"]`);
const SVG = 'http://www.w3.org/2000/svg';
const FILE_KEY = 'rbm-file';

const fmtDate = (iso) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso)
  .toLocaleDateString(locale(lang()), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const fmtTime = (iso) => new Date(iso).toLocaleString(locale(lang()), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short' });
const fmtValue = (value, unit) => {
  const n = Number(value).toLocaleString(locale(lang()));
  if (unit === '%') return lang() === 'de' ? `${n} %` : `${n}%`;
  return `${n} ${unit}`;
};

// New certificates carry language-tagged names. Older ones carry English strings,
// which are shown through the translation table by their id where one exists.
function label(value, key) {
  if (typeof value === 'string') return t(key) !== key ? t(key) : value;
  return localized(value, lang());
}

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function list(slot, rows) {
  $(slot).replaceChildren(...rows.map(([name, value, cls]) => {
    const li = el('li');
    li.append(el('span', name), el('span', value, `res ${cls || ''}`));
    return li;
  }));
}

function group(name, show) {
  document.querySelectorAll(`[data-group="${name}"]`).forEach((n) => { n.hidden = !show; });
}

function drawQr(url) {
  const { size, modules } = qrMatrix(url);
  const quiet = 4;
  const svg = $('qr');
  svg.setAttribute('viewBox', `0 0 ${size + quiet * 2} ${size + quiet * 2}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  let d = '';
  modules.forEach((row, y) => row.forEach((dark, x) => { if (dark) d += `M${x + quiet} ${y + quiet}h1v1h-1z`; }));
  const bg = document.createElementNS(SVG, 'rect');
  bg.setAttribute('width', '100%');
  bg.setAttribute('height', '100%');
  bg.setAttribute('fill', '#fff');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#17151d');
  svg.replaceChildren(bg, path);
}

function renderStatus(state, title, reason, checks = []) {
  const panel = $('title').closest('.verify');
  panel.dataset.state = state;
  $('sealMark').setAttribute('d', state === 'verified' ? 'M22 33l7 7 13-15' : state === 'checking' ? 'M32 22v10l6 4' : 'M24 24l16 16M40 24L24 40');
  for (const slot of ['title', 'reason']) $(slot).removeAttribute('data-i18n');
  $('title').textContent = title;
  $('reason').textContent = reason;
  const dl = $('checks');
  dl.replaceChildren(...checks.flatMap(([k, v, mono]) => [el('dt', k), el('dd', v, mono ? 'mono' : '')]));
  dl.hidden = !checks.length;
}

// Delivery information is unsigned, optional metadata. It never enters the
// certificate verifier or changes its result. Only the matching signed unit's
// own, strictly shaped record may be displayed; ignore all other data.
const DELIVERY_KEYS = new Set(['unit', 'status', 'shipped_date', 'delivered_date', 'warranty_until']);
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isIsoDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

function deliveryRecord(data, id, unit) {
  if (!CERT_ID_RE.test(id) || !isObject(data) || !Object.hasOwn(data, id)) return null;
  const record = data[id];
  if (!isObject(record) || Object.keys(record).some((key) => !DELIVERY_KEYS.has(key))) return null;
  if (typeof record.unit !== 'string' || !/^DS-\d{4}$/.test(record.unit) || record.unit !== unit) return null;
  if (!['shipped', 'delivered'].includes(record.status)) return null;
  for (const key of ['shipped_date', 'delivered_date', 'warranty_until']) {
    if (Object.hasOwn(record, key) && !isIsoDate(record[key])) return null;
  }
  return record;
}

async function loadDelivery(view) {
  if (view.result.status !== 'verified') return null;
  try {
    const response = await fetch(`${view.base}c/status.json`, { cache: 'no-cache', mode: 'same-origin', redirect: 'error' });
    if (!response.ok) return null;
    return deliveryRecord(await response.json(), view.id, view.result.vc.credentialSubject.unitId);
  } catch { return null; } // Missing, offline or malformed: silently omit the line.
}

function renderDelivery(record) {
  const panel = $('delivery');
  const date = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale(lang()), {
    day: lang() === 'de' ? '2-digit' : 'numeric', month: lang() === 'de' ? '2-digit' : 'short', year: 'numeric', timeZone: 'UTC',
  });
  let text = '';
  if (record?.status === 'delivered' && record.delivered_date && record.warranty_until) {
    text = t('deliveryDelivered', { date: date(record.delivered_date), warranty: date(record.warranty_until) });
  } else if (record?.status === 'shipped' && record.shipped_date) {
    text = t('deliveryShipped', { date: date(record.shipped_date) });
  }
  $('deliveryLine').textContent = text;
  $('deliveryCaption').textContent = text ? t('deliveryCaption') : '';
  panel.hidden = !text;
}

function renderCertificate(vc, id) {
  const L = lang();
  const s = vc.credentialSubject;
  const p = s.product || {};
  const ids = s.identifiers || {};
  const r = s.refurbishment || {};
  const d = s.diagnostics || {};
  const prov = s.provenance || {};
  const sim = d.mode === 'simulated';
  const url = `https://${ISSUER_HOST}/c/${id}`;
  const source = (key) => (key ? t(`source.${key}`) : '');

  $('number').textContent = id;
  $('product').textContent = p.name || t('productFallback');
  $('productSub').textContent = [p.colour, p.modelNumber, p.boardRevision && t('board', { b: p.boardRevision })].filter(Boolean).join(' · ');
  $('stamp').hidden = !sim;

  const idRows = [
    [t('idElectronic'), ids.electronicSerial || '—', source(prov.electronicSerial)],
    [t('idHousing'), ids.housingSerial || '—', ids.housingStatus ? t(`housing.${ids.housingStatus}`) : ''],
    [t('idUnit'), s.unitId || '—', t('idUnitNote')],
    [t('idBoard'), p.boardRevision || '—', source(prov.boardRevision)],
    [t('idFirmware'), p.firmware || '—', source(prov.firmware)],
    [t('idCompleted'), r.completed ? fmtDate(r.completed) : '—', ''],
  ];
  $('ids').replaceChildren(...idRows.map(([k, v, note]) => {
    const div = el('div');
    const dd = el('dd', v);
    if (note) dd.append(el('small', note));
    div.append(el('dt', k), dd);
    return div;
  }));

  const work = localizedList(r.work, L);
  const battery = localized(r.battery, L);
  const notes = localized(r.notes, L);
  const grade = typeof r.grade === 'string' ? label(r.grade, `grade.${r.grade}`) : localized(r.grade, L);
  $('summary').textContent = localized(r.summary, L);
  $('work').replaceChildren(...work.map((w) => el('li', w)));
  group('work', work.length > 0);
  $('battery').textContent = [battery, ids.batteryBarcode && t('batteryBarcode', { code: ids.batteryBarcode })].filter(Boolean).join(' ');
  group('battery', !!(battery || ids.batteryBarcode));
  $('grade').textContent = grade;
  group('grade', !!grade);
  $('notes').textContent = notes;
  group('notes', !!notes);
  $('langNote').hidden = L === 'en' || hasLanguage(vc, L) || !(r.summary || work.length);

  list('results', (d.results || []).map((x) => [label(x.name, `test.${x.id}`), t(`result.${x.result}`), `res-${x.result}`]));
  const summary = d.summary || {};
  $('resultsSrc').textContent = [
    t('resultsSummary', { p: summary.passed ?? 0, f: summary.failed ?? 0, n: summary.notTested ?? 0 }),
    source(d.results?.[0]?.source),
    t('testedWith', { date: d.performed ? fmtDate(d.performed) : '', tool: d.tool?.name || t('toolFallback') }),
  ].filter(Boolean).join(' ');
  list('measurements', (d.measurements || []).map((m) => [label(m.name, `measure.${m.id}`), fmtValue(m.value, m.unit), '']));
  group('measurements', (d.measurements || []).length > 0);
  $('stickMeasureNote').hidden = !(d.measurements || []).some((m) =>
    ['left-circularity', 'right-circularity', 'left-centre', 'right-centre'].includes(m.id));
  $('measureSrc').textContent = sim ? t('source.simulated') : t('measureSrc');
  list('bench', (s.manualChecks || []).map((m) => [label(m.name, `check.${m.id}`), t(`result.${m.result}`), `res-${m.result}`]));

  $('url').textContent = url.replace('https://', '');
  $('mirrorUrl').textContent = MIRROR_URL.replace(/^https:\/\//, '').replace(/\/$/, '');
  $('issued').textContent = fmtDate(vc.validFrom || vc.proof.created);
  $('did').textContent = vc.issuer.id || vc.issuer;
  drawQr(url);
  document.getElementById('certificate').hidden = false;
  $('actions').hidden = false;
  document.title = t('docTitle', { id });
}

// Keep the printed certificate on one A4 page (A4 minus 11 mm margins ≈ 710 ×
// 1039 CSS px). html.as-print switches the certificate to its print styles. A long
// certificate is laid out wider (710 / z) and then zoomed by z, so it shrinks to
// fit the page height while still filling the full width: zooming alone would
// leave it narrower than the page with a wide empty margin on the right.
const PRINT_WIDTH_PX = 710;
// Measured on screen just before printing; the printed layout runs a little
// taller (font hinting, line breaks), so leave ~3 % slack.
const PRINT_HEIGHT_PX = 1000;
const MIN_ZOOM = 0.6;

function fitForPrint(cert) {
  cert.style.zoom = '';
  cert.style.width = '';
  const heightAt = (z) => {
    cert.style.width = `${PRINT_WIDTH_PX / z}px`;
    return cert.getBoundingClientRect().height * z;
  };
  let z = 1;
  if (heightAt(1) > PRINT_HEIGHT_PX) {
    // Rendered height grows with z (narrower layout, less shrinking): bisect for
    // the largest zoom that still fits.
    let lo = MIN_ZOOM;
    let hi = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (heightAt(mid) <= PRINT_HEIGHT_PX) lo = mid; else hi = mid;
    }
    z = lo;
  }
  cert.style.width = z < 1 ? `${PRINT_WIDTH_PX / z}px` : '';
  cert.style.zoom = z < 1 ? String(z) : '';
  return z;
}

window.addEventListener('beforeprint', () => {
  const cert = document.getElementById('certificate');
  document.documentElement.classList.add('as-print');
  if (cert && !cert.hidden) fitForPrint(cert);
});
window.addEventListener('afterprint', () => {
  document.documentElement.classList.remove('as-print');
  const cert = document.getElementById('certificate');
  if (cert) { cert.style.zoom = ''; cert.style.width = ''; }
});

// "/" on the site, "/r/" in the studio, "/<repo>/" on a mirror.
const pageBase = () => location.pathname.replace(/[^/]*$/, '').replace(/c\/$/, '');

function reasonText(result) {
  return t(`reason.${result.code || 'network'}`);
}

function render(view) {
  const { result, id, base, fromFile } = view;
  if (view.problem === 'bad_address') return renderStatus('not_found', t('notFoundTitle'), t('badAddress'));
  if (result.status === 'not_found') return renderStatus('not_found', t('notFoundTitle'), t('notPublished', { id }));
  if (result.status === 'withdrawn') return renderStatus('invalid', t('withdrawnTitle'), t('withdrawnReason', { id }));
  if (result.status !== 'verified') return renderStatus('invalid', t('invalidTitle'), `${reasonText(result)} ${t('invalidTail')}`);
  const sim = result.simulated;
  const checks = [
    [t('chkCertificate'), result.id, true],
    [t('chkIssuer'), 'Refurbished by Maghoul', false],
    [t('chkIdentity'), t('chkIdentityValue', { did: result.issuer, v: result.didVersion?.split('-')[0] }), true],
    [t('chkSigned'), `${fmtTime(result.vc.proof.created)} · ML-DSA-44 · ${result.vc.proof.cryptosuite}`, false],
    [t('chkEvidence'), sim ? t('evidenceSim') : t('evidenceHw'), false],
  ];
  if (fromFile) checks.splice(1, 0, [t('chkSource'), t('chkSourceFile'), false]);
  renderStatus('verified', sim ? t('verifiedSimTitle') : t('verifiedTitle'), fromFile ? t('verifiedFileReason') : t('verifiedReason'), checks);
  $('tech').hidden = false;
  $('rawLink').href = `${base}c/${result.id}.json`;
  $('simBanner').hidden = !sim;
  const save = $('save');
  save.href = certificatePdfPath(base, result.id, lang());
  save.setAttribute('download', t('pdfName', { id: result.id }));
  save.hidden = false;
  renderCertificate(result.vc, result.id);
}

async function load() {
  const loc = locateCertificate(location);
  if (!loc) return { base: pageBase(), problem: 'bad_address', result: {} };
  // <certificate address>#file: check the copy the visitor chose on the landing page.
  if (location.hash === '#file') {
    let text = null;
    try { text = sessionStorage.getItem(FILE_KEY); } catch { /* storage blocked */ }
    if (!text) return { id: loc.id, base: loc.base, result: { status: 'invalid', code: 'no_file' } };
    try {
      const result = await checkCredential(JSON.parse(text), { id: loc.id, base: loc.base });
      if (result.status === 'verified' && await publicationState(loc.id, { base: loc.base }) === 'withdrawn') {
        return { id: loc.id, base: loc.base, result: { ...result, status: 'withdrawn' } };
      }
      return { id: loc.id, base: loc.base, fromFile: true, result };
    } catch {
      return { id: loc.id, base: loc.base, result: { status: 'invalid', code: 'unreadable' } };
    }
  }
  try {
    return { id: loc.id, base: loc.base, result: await checkCertificate(loc.id, { base: loc.base }) };
  } catch {
    return { id: loc.id, base: loc.base, result: { status: 'invalid', code: 'network' } };
  }
}

async function main() {
  initI18n();
  const view = await load();
  for (const slot of ['homeLink', 'anotherLink', 'anotherBtn']) $(slot).href = view.base;
  $('logLink').href = `${view.base}.well-known/did.jsonl`;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  $('mirrorNote').hidden = location.hostname === ISSUER_HOST || local;
  render(view);
  let delivery = null;
  onLanguageChange(() => { render(view); renderDelivery(delivery); });
  // Do not wait for this optional request before showing the verification result.
  loadDelivery(view).then((record) => { delivery = record; renderDelivery(delivery); });
  $('print').addEventListener('click', () => window.print());
  if (new URLSearchParams(location.search).get('print') === '1') setTimeout(() => window.print(), 300);
  document.documentElement.dataset.ready = 'true';
}

main();
