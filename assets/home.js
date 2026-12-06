// Landing page: certificate lookup, saved-copy check, and a live check of the
// issuer identity log. Works on refurbished.maghoul.com and on a mirror.
import { resolveDidWebvh } from './trust.js?v=e1aa7a44a9';
import { normalizeCertificateId, extractCertificateFromPdf, ISSUER_HOST, CERT_ID_RE } from './certificate.js?v=697afffae2';
import { initI18n, onLanguageChange, t, lang, locale, STRINGS } from './i18n.js?v=69980a4cd3';

import { registerBrandStrings } from './brand-content.js?v=8f3229a27d';
import { renderListings } from './listings.js?v=944eb16ae2';

const FILE_KEY = 'rbm-file';
const MAX_FILE = 8 * 1024 * 1024;
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
// Pretty /c/<id> addresses need the issuer's web server; mirrors use certificate.html?id=.
const certificateUrl = (id) => (location.hostname === ISSUER_HOST || local ? `c/${id}` : `certificate.html?id=${id}`);

registerBrandStrings(STRINGS);
initI18n();
document.querySelector('[data-slot="mirrorNote"]').hidden = location.hostname === ISSUER_HOST || local;

const form = document.getElementById('lookup');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = normalizeCertificateId(form.elements.cert.value);
  const note = document.getElementById('lookup-note');
  if (!id) {
    note.textContent = t('lookupHint');
    return;
  }
  location.href = certificateUrl(id);
});

// ---------------------------------------------------------------- saved copy
const drop = document.getElementById('drop');
const input = document.getElementById('drop-file');
const dropNote = document.getElementById('drop-note');

async function openFile(file) {
  dropNote.textContent = t('dropChecking');
  try {
    if (!file || file.size > MAX_FILE) throw new Error('unsupported');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const text = new TextDecoder().decode(bytes.subarray(0, 5)) === '%PDF-'
      ? await extractCertificateFromPdf(bytes)
      : new TextDecoder().decode(bytes);
    const vc = JSON.parse(text);
    const id = vc?.credentialSubject?.certificateNumber;
    if (typeof id !== 'string' || !CERT_ID_RE.test(id)) throw new Error('not a certificate');
    sessionStorage.setItem(FILE_KEY, JSON.stringify(vc));
    location.href = `${certificateUrl(id)}#file`;
  } catch {
    dropNote.textContent = t('dropNoCert');
  }
}

input.addEventListener('change', () => openFile(input.files[0]));
drop.addEventListener('dragover', (event) => { event.preventDefault(); drop.classList.add('is-over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
drop.addEventListener('drop', (event) => {
  event.preventDefault();
  drop.classList.remove('is-over');
  openFile(event.dataTransfer.files[0]);
});

// ---------------------------------------------------------------- issuer identity
const didEl = document.getElementById('issuer-did');
const statusEl = document.getElementById('issuer-status');
let identity = null;

function showIdentity() {
  if (!identity) return;
  if (identity.ok) {
    didEl.textContent = identity.did;
    statusEl.textContent = t('issuerOk', {
      v: identity.metadata.versionId.split('-')[0],
      date: new Date(identity.metadata.created).toLocaleDateString(locale(lang()), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
    });
    statusEl.className = 'status-ok';
  } else {
    didEl.textContent = t('unavailable');
    statusEl.textContent = t('issuerBad');
    statusEl.className = 'status-bad';
  }
}

didEl.textContent = t('loading');
statusEl.textContent = t('issuerChecking');
onLanguageChange(() => {
  if (identity) showIdentity();
  else { didEl.textContent = t('loading'); statusEl.textContent = t('issuerChecking'); }
  const note = document.getElementById('lookup-note');
  if (note.textContent) note.textContent = t('lookupHint');
  if (dropNote.textContent) dropNote.textContent = t('dropNoCert');
});

(async () => {
  try {
    const res = await fetch('.well-known/did.jsonl', { cache: 'no-cache' });
    if (!res.ok) throw new Error('unavailable');
    const log = await res.text();
    const did = JSON.parse(log.split('\n')[0]).state.id;
    const { metadata } = await resolveDidWebvh(did, log);
    identity = { ok: true, did, metadata };
  } catch {
    identity = { ok: false };
  }
  showIdentity();
})();

// ---------------------------------------------------------------- workshop listings
const listingEl = document.getElementById('listings');
let listingData = null;
let listingsFailed = false;
function showListings() {
  if (listingData !== null) {
    renderListings(listingEl, listingData, { language: lang(), translate: t, certificateUrl });
  } else {
    const key = listingsFailed ? 'listingsError' : 'listingsLoading';
    const state = document.createElement('p');
    state.setAttribute('class', 'listing-state');
    state.setAttribute('data-i18n', key);
    state.textContent = t(key);
    listingEl.replaceChildren(state);
  }
}
// Match the existing mirror route convention without changing certificate verification.
const exampleLink = document.querySelector('[data-example-certificate]');
exampleLink.setAttribute('href', certificateUrl('RBM-0QFQ-6SFY'));
onLanguageChange(showListings);
(async () => {
  try {
    const response = await fetch('listings.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('unavailable');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('invalid listings');
    listingData = data;
  } catch { listingsFailed = true; }
  showListings();
})();
