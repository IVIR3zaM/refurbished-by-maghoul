// Certificate checks for refurbished.maghoul.com (no DOM; tested in Node).
import { resolveDidWebvh, verifyCredential } from './trust.js?v=f4363b7be7';
import qrcode from './vendor/qrcode.mjs?v=ea91d7118a';

export const ISSUER_HOST = 'refurbished.maghoul.com';
export const MIRROR_URL = 'https://ivir3zam.github.io/refurbished-by-maghoul/';
export const CERT_ID_RE = /^RBM-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;
export const LANGUAGES = ['de', 'en'];

// "/c/RBM-…" on the public site, "/r/c/RBM-…" in the local issuing studio.
export function certificateIdFromPath(pathname) {
  const match = /^(\/(?:r\/)?)c\/([^/]+)$/.exec(pathname);
  if (!match || !CERT_ID_RE.test(match[2])) return null;
  return { id: match[2], base: match[1] };
}

// Mirrors (e.g. GitHub Pages) cannot rewrite paths, so they use certificate.html?id=….
export function locateCertificate({ pathname, search }) {
  const byPath = certificateIdFromPath(pathname);
  if (byPath) return byPath;
  const page = /^((?:\/[^/]+)*\/)certificate\.html$/.exec(pathname);
  const id = new URLSearchParams(search || '').get('id');
  if (!page || !id || !CERT_ID_RE.test(id)) return null;
  return { id, base: page[1] };
}

export const certificatePdfPath = (base, id, lang) => `${base}c/${id}.${lang}.pdf`;

// Signed text is either a plain string (certificates issued before 2026-11-29) or
// a W3C VC 2.0 language-tagged array: [{ "@value": "...", "@language": "de" }, ...].
const tagged = (v) => v && typeof v === 'object' && typeof v['@value'] === 'string' && typeof v['@language'] === 'string';

export function localized(value, lang) {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return '';
  const items = value.filter(tagged);
  const hit = items.find((v) => v['@language'] === lang) || items.find((v) => v['@language'] === 'en') || items[0];
  return hit ? hit['@value'] : '';
}

export function localizedList(value, lang) {
  if (!Array.isArray(value)) return [];
  if (value.every((v) => typeof v === 'string')) return value;
  const items = value.filter(tagged);
  const langs = new Set(items.map((v) => v['@language']));
  const pick = langs.has(lang) ? lang : langs.has('en') ? 'en' : items[0]?.['@language'];
  return items.filter((v) => v['@language'] === pick).map((v) => v['@value']);
}

export function hasLanguage(vc, lang) {
  return JSON.stringify(vc?.credentialSubject?.refurbishment || {}).includes(`"@language":"${lang}"`);
}

export function normalizeCertificateId(input) {
  const raw = String(input || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 16);
  const body = raw.startsWith('RBM') ? raw.slice(3) : raw;
  const id = `RBM-${body.slice(0, 4)}-${body.slice(4, 8)}`;
  return body.length === 8 && CERT_ID_RE.test(id) ? id : null;
}

const issuerHost = (did) => did.split(':')[3];

const getText = (fetch) => async (path) => {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) return null;
  return res.text();
};

export async function checkCertificate(id, { base = '/', fetch = globalThis.fetch, now = new Date() } = {}) {
  if (!CERT_ID_RE.test(id)) return { status: 'not_found', reason: 'That is not a certificate number.', code: 'bad_number' };
  let vc;
  try {
    const text = await getText(fetch)(`${base}c/${id}.json`);
    if (text === null) return { status: 'not_found', reason: `No certificate ${id} has been published.`, code: 'not_published' };
    vc = JSON.parse(text);
  } catch {
    return { status: 'invalid', reason: 'The certificate file could not be read.', code: 'unreadable' };
  }
  return checkCredential(vc, { id, base, fetch, now });
}

// Whether the issuer still publishes a certificate. A saved copy keeps a valid
// signature after the issuer withdraws it, so file checks also ask the site:
// 404 → withdrawn; no answer → unknown (the offline check still stands).
export async function publicationState(id, { base = '/', fetch = globalThis.fetch } = {}) {
  try {
    const res = await fetch(`${base}c/${id}.json`, { method: 'HEAD', cache: 'no-cache' });
    if (res.ok) return 'published';
    return res.status === 404 ? 'withdrawn' : 'unknown';
  } catch {
    return 'unknown';
  }
}

// Verifies a signed certificate, wherever it came from (the site, a mirror, or a
// file the visitor supplies), against the issuer identity log published at `base`.
export async function checkCredential(vc, { id, base = '/', fetch = globalThis.fetch, now = new Date() } = {}) {
  const issuer = typeof vc?.issuer === 'string' ? vc.issuer : vc?.issuer?.id;
  const subject = vc?.credentialSubject || {};
  const number = typeof subject.certificateNumber === 'string' ? subject.certificateNumber : '';
  const simulated = subject?.diagnostics?.mode === 'simulated';
  const base_ = { vc, issuer, simulated, id: number };
  if (!CERT_ID_RE.test(number) || (id && number !== id) || vc?.id !== `https://${ISSUER_HOST}/c/${number}`) {
    return { ...base_, status: 'invalid', reason: 'The certificate number inside the document does not match this address.', code: 'number_mismatch' };
  }
  if (typeof issuer !== 'string' || !issuer.startsWith('did:webvh:') || issuerHost(issuer) !== ISSUER_HOST) {
    return { ...base_, status: 'invalid', reason: 'This certificate was not issued by Refurbished by Maghoul.', code: 'foreign_issuer' };
  }

  let resolution;
  const resolveDid = async (did) => {
    const log = await getText(fetch)(`${base}.well-known/did.jsonl`);
    if (log === null) throw new Error('issuer identity log unavailable');
    resolution = await resolveDidWebvh(did, log, { now });
    return resolution.didDocument;
  };
  const result = await verifyCredential(vc, { resolveDid, now });
  if (!result.verified) return { ...base_, status: 'invalid', reason: `Verification failed: ${result.reason}.`, code: 'bad_signature' };
  return {
    ...base_,
    status: 'verified',
    verificationMethod: result.verificationMethod,
    didVersion: resolution?.metadata.versionId,
    didUpdated: resolution?.metadata.updated,
  };
}

// Finds the certificate JSON embedded in a PDF made by the studio (an
// /EmbeddedFile stream). Handles uncompressed and /FlateDecode streams, which is
// what PDF tools produce when they re-save a document.
export async function extractCertificateFromPdf(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let text = '';
  for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000));
  if (!text.startsWith('%PDF-')) return null;
  const marker = /\/Type\s*\/EmbeddedFile\b/g;
  let m;
  while ((m = marker.exec(text))) {
    const dictStart = text.lastIndexOf('obj', m.index);
    const streamAt = text.indexOf('stream', m.index);
    if (dictStart < 0 || streamAt < 0) continue;
    const dict = text.slice(dictStart, streamAt);
    const length = /\/Length\s+(\d+)(?=\s*[/>])/.exec(dict); // direct lengths only, never 'n 0 R'
    if (!length) continue;
    let start = streamAt + 'stream'.length;
    if (text[start] === '\r') start++;
    if (text[start] === '\n') start++;
    let body = data.subarray(start, start + Number(length[1]));
    if (/\/Filter\s*\/FlateDecode/.test(dict)) {
      try { body = await inflate(body); } catch { continue; }
    } else if (/\/Filter/.test(dict)) continue;
    const json = new TextDecoder('utf-8', { fatal: false }).decode(body);
    if (json.trimStart().startsWith('{')) return json;
  }
  return null;
}

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export function qrMatrix(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  const modules = Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => qr.isDark(r, c)));
  return { size, modules };
}
