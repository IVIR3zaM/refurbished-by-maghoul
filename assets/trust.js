// Refurbished by Maghoul — trust library shared by the public verifier (browser)
// and the private issuing studio (Node). WebCrypto for SHA-256; ML-DSA from the
// vendored @noble/post-quantum bundle (see vendor/README.md).
//
// Standards used:
//   - did:webvh v1.0 (https://identity.foundation/didwebvh/v1.0/) for the issuer DID
//   - W3C Verifiable Credentials Data Model 2.0
//   - W3C Data Integrity, cryptosuites eddsa-jcs-2022 (Ed25519) and mldsa44-jcs-2024
//     (ML-DSA-44, FIPS 204; W3C Quantum-Safe Cryptosuites v0.3 — post-quantum, experimental),
//     both over RFC 8785 JCS
//
// Owner decision, 1 Dec 2026: certificates are signed with ML-DSA-44 only (an Ed25519-signed
// certificate is refused, so certificates cannot be downgraded). The did:webvh update key is
// Ed25519 so that did:webvh 1.0 resolvers (e.g. the Universal Resolver) resolve the identity;
// ML-DSA-44 log entries are also accepted, for swapping the update key once resolvers
// support post-quantum suites.
//
// Deliberately unsupported (rejected rather than half-implemented): did:webvh
// witnesses, key pre-rotation and portable DIDs. The issuer DID uses none of them.
import { ml_dsa44 } from './vendor/ml-dsa44.mjs?v=ed5b08e4d4';

const subtle = globalThis.crypto.subtle;
const utf8 = new TextEncoder();

// ------------------------------------------------------------ encodings
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const B58_INDEX = new Map([...B58].map((c, i) => [c, i]));

export const base58btc = {
  encode(bytes) {
    const digits = [0];
    for (const byte of bytes) {
      let carry = byte;
      for (let i = 0; i < digits.length; i++) {
        carry += digits[i] << 8;
        digits[i] = carry % 58;
        carry = (carry / 58) | 0;
      }
      while (carry > 0) { digits.push(carry % 58); carry = (carry / 58) | 0; }
    }
    let out = '';
    for (const byte of bytes) { if (byte !== 0) break; out += '1'; }
    if (bytes.length && !bytes.every((b) => b === 0)) {
      for (let i = digits.length - 1; i >= 0; i--) out += B58[digits[i]];
    }
    return out;
  },
  decode(text) {
    if (typeof text !== 'string' || text.length > 8192) throw new Error('invalid base58 input');
    const bytes = [0];
    for (const char of text) {
      const value = B58_INDEX.get(char);
      if (value === undefined) throw new Error('invalid base58 character');
      let carry = value;
      for (let i = 0; i < bytes.length; i++) {
        carry += bytes[i] * 58;
        bytes[i] = carry & 0xff;
        carry >>= 8;
      }
      while (carry > 0) { bytes.push(carry & 0xff); carry >>= 8; }
    }
    let zeros = 0;
    while (zeros < text.length && text[zeros] === '1') zeros++;
    const body = text.length === zeros ? [] : bytes.reverse();
    const start = body.findIndex((b) => b !== 0);
    return new Uint8Array([...new Array(zeros).fill(0), ...(start < 0 ? [] : body.slice(start))]);
  },
};

function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) { out.set(p, offset); offset += p.length; }
  return out;
}

function hexToBytes(hex) {
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new Error('seed must be 32 bytes of hex');
  return new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)));
}

// RFC 8785 JSON Canonicalization Scheme. ECMAScript number and string
// serialization already match the RFC; only object key order needs care
// (default sort compares UTF-16 code units, as the RFC requires).
export function canonicalize(value) {
  if (value === null || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('JCS: numbers must be finite');
    return JSON.stringify(value);
  }
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => canonicalize(v ?? null)).join(',')}]`;
  if (typeof value === 'object') {
    const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
  }
  throw new Error(`JCS: unsupported type ${typeof value}`);
}

export async function sha256(bytes) {
  return new Uint8Array(await subtle.digest('SHA-256', bytes));
}

// base58btc(multihash(sha256(JCS(value)))) — the did:webvh SCID / entryHash form.
async function hashJcs(value) {
  const digest = await sha256(utf8.encode(canonicalize(value)));
  return base58btc.encode(concat(new Uint8Array([0x12, 0x20]), digest));
}

// ------------------------------------------------------------ keys
// Each key algorithm is tied to exactly one cryptosuite (the key decides the suite, so a
// proof can never claim a different one):
//   Ed25519    eddsa-jcs-2022    did:webvh update key — the suite did:webvh 1.0 resolvers accept
//   ML-DSA-44  mldsa44-jcs-2024  certificate (assertion) key — post-quantum; also accepted for
//                                log entries so the update key can later be swapped to ML-DSA
const ALGORITHMS = {
  Ed25519: { codec: [0xed, 0x01], publicKeyBytes: 32, signatureBytes: 64, cryptosuite: 'eddsa-jcs-2022' },
  'ML-DSA-44': { codec: [0x90, 0x24], publicKeyBytes: 1312, signatureBytes: 2420, cryptosuite: 'mldsa44-jcs-2024' }, // 0x1210 mldsa-44-pub
};
// Certificates are only accepted with the post-quantum suite.
export const CERTIFICATE_CRYPTOSUITE = ALGORITHMS['ML-DSA-44'].cryptosuite;
export const CERTIFICATE_KEY_ALGORITHM = 'ML-DSA-44';
export const cryptosuiteFor = (algorithm) => ALGORITHMS[algorithm].cryptosuite;
const PKCS8_ED25519_PREFIX = new Uint8Array([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20]);

function algorithmOfKey(publicKey) {
  const found = Object.entries(ALGORITHMS).find(([, a]) => publicKey instanceof Uint8Array && publicKey.length === a.publicKeyBytes);
  if (!found) throw new Error('unsupported public key (Ed25519 or ML-DSA-44 expected)');
  return found[0];
}

export function publicKeyToMultikey(publicKey) {
  const { codec } = ALGORITHMS[algorithmOfKey(publicKey)];
  return 'z' + base58btc.encode(concat(new Uint8Array(codec), publicKey));
}

export function parseMultikey(multikey) {
  if (typeof multikey !== 'string' || !multikey.startsWith('z')) throw new Error('multikey must be base58btc');
  const bytes = base58btc.decode(multikey.slice(1));
  for (const [algorithm, a] of Object.entries(ALGORITHMS)) {
    if (bytes.length === a.publicKeyBytes + 2 && bytes[0] === a.codec[0] && bytes[1] === a.codec[1]) return { algorithm, publicKey: bytes.slice(2) };
  }
  throw new Error('multikey is not an Ed25519 or ML-DSA-44 public key');
}

export const multikeyToPublicKey = (multikey) => parseMultikey(multikey).publicKey;

function seedBytes(seed) {
  const raw = typeof seed === 'string' ? hexToBytes(seed) : seed;
  if (!(raw instanceof Uint8Array) || raw.length !== 32) throw new Error('seed must be 32 bytes');
  return raw;
}

// Imports a 32-byte Ed25519 seed (hex or bytes). The studio keeps seeds in the macOS
// Keychain; the returned signer never exposes them.
export async function ed25519FromSeed(seed) {
  const key = await subtle.importKey('pkcs8', concat(PKCS8_ED25519_PREFIX, seedBytes(seed)), { name: 'Ed25519' }, true, ['sign']);
  const jwk = await subtle.exportKey('jwk', key);
  const b64 = jwk.x.replace(/-/g, '+').replace(/_/g, '/');
  const publicKey = Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));
  return { algorithm: 'Ed25519', publicKey, sign: async (bytes) => new Uint8Array(await subtle.sign({ name: 'Ed25519' }, key, bytes)) };
}

// Derives an ML-DSA-44 key pair from its 32-byte FIPS 204 seed (ξ, hex or bytes).
export async function mlDsa44FromSeed(seed) {
  const { publicKey, secretKey } = ml_dsa44.keygen(seedBytes(seed));
  // Pure ML-DSA, empty context, hedged (randomized) as FIPS 204 recommends.
  return { algorithm: 'ML-DSA-44', publicKey, sign: async (bytes) => ml_dsa44.sign(bytes, secretKey) };
}

// ------------------------------------------------------------ Data Integrity (eddsa-jcs-2022, mldsa44-jcs-2024)
// Both suites hash the same way: SHA-256(JCS(proof config)) || SHA-256(JCS(document)).
async function proofHash(document, proofConfig) {
  const config = { ...proofConfig };
  if (document['@context'] !== undefined) config['@context'] = document['@context'];
  return concat(await sha256(utf8.encode(canonicalize(config))), await sha256(utf8.encode(canonicalize(document))));
}

// The proof also carries the document's @context when there is one. The hash is the same
// either way (the spec adds it to the proof config), but implementations that hash only
// what the proof states (e.g. affinidi-data-integrity, used by didwebvh-rs) then agree too.
export async function createProof(document, { verificationMethod, created, sign, cryptosuite = CERTIFICATE_CRYPTOSUITE, proofPurpose = 'assertionMethod' }) {
  if (!Object.values(ALGORITHMS).some((a) => a.cryptosuite === cryptosuite)) throw new Error(`unsupported cryptosuite ${cryptosuite}`);
  const config = { type: 'DataIntegrityProof', cryptosuite, verificationMethod, created, proofPurpose };
  if (document['@context'] !== undefined) config['@context'] = document['@context'];
  const signature = await sign(await proofHash(document, config));
  return { ...config, proofValue: 'z' + base58btc.encode(signature) };
}

// `document` is the secured document without its `proof` property. The key's algorithm
// decides the only cryptosuite the proof may use.
export async function verifyProof(document, proof, publicKey) {
  try {
    const algorithm = algorithmOfKey(publicKey);
    const a = ALGORITHMS[algorithm];
    if (proof?.type !== 'DataIntegrityProof' || proof.cryptosuite !== a.cryptosuite) return false;
    if (typeof proof.proofValue !== 'string' || !proof.proofValue.startsWith('z')) return false;
    const signature = base58btc.decode(proof.proofValue.slice(1));
    if (signature.length !== a.signatureBytes) return false;
    const { proofValue, ...config } = proof;
    if (config['@context'] !== undefined && canonicalize(config['@context']) !== canonicalize(document['@context'])) return false;
    delete config['@context'];
    const data = await proofHash(document, config);
    if (algorithm === 'ML-DSA-44') return ml_dsa44.verify(signature, data, publicKey) === true;
    const key = await subtle.importKey('raw', publicKey, { name: 'Ed25519' }, false, ['verify']);
    return await subtle.verify({ name: 'Ed25519' }, key, signature, data);
  } catch {
    return false;
  }
}

// ------------------------------------------------------------ did:webvh
export class ResolutionError extends Error {
  constructor(code, detail) {
    super(`${code}: ${detail}`);
    this.code = code;
  }
}

const METHOD = 'did:webvh:1.0';
const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?)+(?::\d{1,5})?$/;
const TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;

function parseDid(did) {
  if (typeof did !== 'string' || did.length > 512 || !did.startsWith('did:webvh:')) {
    throw new ResolutionError('invalidDid', 'not a did:webvh DID');
  }
  const [scid, host, ...path] = did.slice('did:webvh:'.length).split(':');
  const domain = (host || '').replace(/%3A/i, ':');
  if (!scid || !DOMAIN_RE.test(domain) || path.some((s) => !/^[A-Za-z0-9._~-]+$/.test(s))) {
    throw new ResolutionError('invalidDid', 'malformed DID');
  }
  return { scid, domain, path };
}

export function didWebvhLogUrl(did) {
  const { domain, path } = parseDid(did);
  return path.length ? `https://${domain}/${path.join('/')}/did.jsonl` : `https://${domain}/.well-known/did.jsonl`;
}

export async function entryHash(entry) {
  const { proof, ...rest } = entry;
  return hashJcs(rest);
}

function withoutProof(entry) {
  const { proof, ...rest } = entry;
  return rest;
}

export async function createDidWebvh({ domain, path = [], updateKeys, sign, versionTime, state }) {
  if (!DOMAIN_RE.test(domain)) throw new Error('invalid domain');
  if (!Array.isArray(updateKeys) || updateKeys.length === 0) throw new Error('updateKeys required');
  const preliminary = {
    versionId: '{SCID}',
    versionTime,
    parameters: {
      method: METHOD, scid: '{SCID}', updateKeys, portable: false,
      nextKeyHashes: [], watchers: [], witness: {}, deactivated: false,
    },
    state,
  };
  const scid = await hashJcs(preliminary);
  const entry = JSON.parse(JSON.stringify(preliminary).replaceAll('{SCID}', scid));
  entry.versionId = `1-${await entryHash(entry)}`; // entry.versionId was set to the SCID by the replacement
  const signer = updateKeys[0];
  const cryptosuite = cryptosuiteFor(parseMultikey(signer).algorithm);
  entry.proof = [await createProof(entry, { verificationMethod: `did:key:${signer}#${signer}`, created: versionTime, sign, cryptosuite })];
  const did = ['did:webvh', scid, domain.replace(':', '%3A'), ...path].join(':');
  if (entry.state.id !== did) throw new Error('state.id must be the DID with the {SCID} placeholder');
  return { did, scid, log: JSON.stringify(entry) + '\n' };
}

function normalizeParameters(p) {
  const out = {};
  for (const [k, v] of Object.entries(p || {})) {
    if (v === null) out[k] = ['witness'].includes(k) ? {} : ['ttl'].includes(k) ? undefined : [];
    else out[k] = v;
  }
  return out;
}

function assertSupported(p) {
  if (p.method !== undefined && p.method !== METHOD) throw new ResolutionError('invalidDid', `unsupported method version ${p.method}`);
  if (p.witness && Array.isArray(p.witness.witnesses) && p.witness.witnesses.length) throw new ResolutionError('invalidDid', 'unsupported: witnesses');
  if (Array.isArray(p.nextKeyHashes) && p.nextKeyHashes.length) throw new ResolutionError('invalidDid', 'unsupported: key pre-rotation');
  if (p.portable === true) throw new ResolutionError('invalidDid', 'unsupported: portable DIDs');
}

// did:webvh defines #files and #whois services unless the DID document overrides them.
function withImplicitServices(did, { domain, path }, state) {
  const base = `https://${domain}${path.length ? `/${path.join('/')}` : ''}`;
  const services = Array.isArray(state.service) ? [...state.service] : [];
  const has = (fragment) => services.some((s) => s?.id === fragment || s?.id === `${did}${fragment}`);
  if (!has('#files')) services.push({ id: '#files', type: 'relativeRef', serviceEndpoint: base });
  if (!has('#whois')) {
    services.push({ '@context': 'https://identity.foundation/linked-vp/contexts/v1', id: '#whois', type: 'LinkedVerifiablePresentation', serviceEndpoint: `${base}/whois.vp` });
  }
  return { ...state, service: services };
}

export async function resolveDidWebvh(did, logText, { now = new Date() } = {}) {
  const requested = parseDid(did);
  if (typeof logText !== 'string' || logText.length > 1_000_000) throw new ResolutionError('invalidDid', 'log too large');
  const lines = logText.split('\n').filter((l) => l.trim());
  if (!lines.length) throw new ResolutionError('notFound', 'empty DID log');

  let params = {};
  let prevVersionId = null;
  let prevTime = null;
  let created = null;
  let last = null;
  for (let i = 0; i < lines.length; i++) {
    let entry;
    try { entry = JSON.parse(lines[i]); } catch { throw new ResolutionError('invalidDid', `entry ${i + 1} is not JSON`); }
    const { versionId, versionTime, parameters, state } = entry;
    if (typeof versionId !== 'string' || typeof versionTime !== 'string' || typeof parameters !== 'object' || parameters === null || typeof state !== 'object' || state === null) {
      throw new ResolutionError('invalidDid', `entry ${i + 1} is malformed`);
    }
    const p = normalizeParameters(parameters);
    if (i === 0) {
      if (p.method !== METHOD) throw new ResolutionError('invalidDid', 'first entry must declare did:webvh:1.0');
      if (typeof p.scid !== 'string') throw new ResolutionError('invalidDid', 'missing scid');
      if (requested.scid !== p.scid) throw new ResolutionError('invalidDid', 'DID SCID does not match the log');
      if (!Array.isArray(p.updateKeys) || !p.updateKeys.length) throw new ResolutionError('invalidDid', 'missing updateKeys');
    } else if (p.scid !== undefined && p.scid !== params.scid) {
      throw new ResolutionError('invalidDid', 'scid cannot change');
    }
    assertSupported(p);
    const authorizedKeys = i === 0 ? p.updateKeys : params.updateKeys;
    params = { ...params, ...p };

    if (state.id !== did) throw new ResolutionError('invalidDid', `entry ${i + 1} is for another DID`);

    const dash = versionId.indexOf('-');
    if (versionId.slice(0, dash) !== String(i + 1)) throw new ResolutionError('invalidDid', `entry ${i + 1} has a wrong version number`);
    const expectedHash = await entryHash({ ...withoutProof(entry), versionId: i === 0 ? params.scid : prevVersionId });
    if (versionId.slice(dash + 1) !== expectedHash) throw new ResolutionError('invalidDid', `entry ${i + 1} entryHash mismatch`);

    if (i === 0) {
      const text = JSON.stringify({ ...withoutProof(entry), versionId: '{SCID}' }).replaceAll(params.scid, '{SCID}');
      if (await hashJcs(JSON.parse(text)) !== params.scid) throw new ResolutionError('invalidDid', 'SCID does not match the genesis entry');
    }

    if (!TIME_RE.test(versionTime)) throw new ResolutionError('invalidDid', `entry ${i + 1} versionTime is not UTC ISO 8601`);
    const time = new Date(versionTime);
    if (Number.isNaN(time.getTime())) throw new ResolutionError('invalidDid', `entry ${i + 1} versionTime is invalid`);
    if (prevTime && time <= prevTime) throw new ResolutionError('invalidDid', `entry ${i + 1} versionTime must increase`);
    if (time > now) throw new ResolutionError('invalidDid', `entry ${i + 1} versionTime is in the future`);

    const proofs = Array.isArray(entry.proof) ? entry.proof : entry.proof ? [entry.proof] : [];
    if (!proofs.length) throw new ResolutionError('invalidProof', `entry ${i + 1} has no proof`);
    for (const proof of proofs) {
      if (proof?.type !== 'DataIntegrityProof' || !['eddsa-jcs-2022', 'mldsa44-jcs-2024'].includes(proof.cryptosuite) || proof.proofPurpose !== 'assertionMethod') {
        throw new ResolutionError('invalidProof', `entry ${i + 1} proof has the wrong type, suite or purpose`);
      }
      const match = /^did:key:(z[1-9A-HJ-NP-Za-km-z]+)#(z[1-9A-HJ-NP-Za-km-z]+)$/.exec(proof.verificationMethod || '');
      if (!match || match[1] !== match[2]) throw new ResolutionError('invalidProof', `entry ${i + 1} proof key is malformed`);
      if (!authorizedKeys.includes(match[1])) throw new ResolutionError('invalidProof', `entry ${i + 1} is signed by a key that is not authorized`);
      if (!await verifyProof(withoutProof(entry), proof, multikeyToPublicKey(match[1]))) {
        throw new ResolutionError('invalidProof', `entry ${i + 1} signature is invalid`);
      }
    }

    created ??= versionTime;
    prevVersionId = versionId;
    prevTime = time;
    last = entry;
  }

  const deactivated = params.deactivated === true;
  return {
    didDocument: deactivated ? null : withImplicitServices(did, requested, last.state),
    metadata: {
      versionId: last.versionId, versionTime: last.versionTime, created, updated: last.versionTime,
      scid: params.scid, portable: false, deactivated, updateKeys: params.updateKeys,
    },
  };
}

// ------------------------------------------------------------ Verifiable Credentials
export async function issueCredential(credential, { verificationMethod, created, sign, cryptosuite = CERTIFICATE_CRYPTOSUITE }) {
  const { proof, ...unsecured } = credential;
  return { ...unsecured, proof: await createProof(unsecured, { verificationMethod, created, sign, cryptosuite }) };
}

// resolveDid(did) must return the issuer's current DID document (or null).
export async function verifyCredential(vc, { resolveDid, now = new Date() }) {
  const fail = (reason) => ({ verified: false, reason });
  try {
    if (!vc || typeof vc !== 'object' || Array.isArray(vc)) return fail('not a credential');
    const { proof, ...unsecured } = vc;
    if (!Array.isArray(vc['@context']) || vc['@context'][0] !== 'https://www.w3.org/ns/credentials/v2') return fail('not a VC 2.0 credential');
    if (!Array.isArray(vc.type) || !vc.type.includes('VerifiableCredential')) return fail('not a verifiable credential');
    if (!proof || Array.isArray(proof) || typeof proof !== 'object') return fail('exactly one proof is required');
    const issuer = typeof vc.issuer === 'string' ? vc.issuer : vc.issuer?.id;
    if (typeof issuer !== 'string' || !issuer.startsWith('did:webvh:')) return fail('issuer must be a did:webvh DID');
    if (typeof proof.verificationMethod !== 'string' || !proof.verificationMethod.startsWith(`${issuer}#`)) {
      return fail('the signing key does not belong to the issuer');
    }
    if (proof.proofPurpose !== 'assertionMethod') return fail('proof purpose must be assertionMethod');
    const didDocument = await resolveDid(issuer);
    if (!didDocument) return fail('issuer DID is deactivated or cannot be resolved');
    const method = (didDocument.verificationMethod || []).find((m) => m.id === proof.verificationMethod);
    if (!method || method.type !== 'Multikey') return fail('signing key is not in the issuer DID document');
    if (proof.cryptosuite !== CERTIFICATE_CRYPTOSUITE || parseMultikey(method.publicKeyMultibase).algorithm !== CERTIFICATE_KEY_ALGORITHM) {
      return fail('certificates must carry a post-quantum ML-DSA-44 signature');
    }
    const assertion = (didDocument.assertionMethod || []).some((a) => (typeof a === 'string' ? a : a?.id) === method.id);
    if (!assertion) return fail('signing key is not authorized to issue credentials');
    if (!await verifyProof(unsecured, proof, multikeyToPublicKey(method.publicKeyMultibase))) {
      return fail('signature does not match the content');
    }
    if (vc.validFrom && !(new Date(vc.validFrom) <= now)) return fail('credential is not valid yet');
    if (vc.validUntil && !(new Date(vc.validUntil) > now)) return fail('credential has expired');
    return { verified: true, issuer, verificationMethod: method.id, didDocument };
  } catch (error) {
    return fail(error instanceof ResolutionError ? `issuer DID failed verification (${error.message})` : 'credential could not be verified');
  }
}

// ------------------------------------------------------------ Verifiable Presentations (did:webvh /whois)
// did:webvh 1.0 "whois": <host>/whois.vp is a W3C VC 2.0 presentation signed by the DID that
// contains at least one credential whose credentialSubject.id is the DID. It is a static,
// public file with no challenge, so it is signed like the certificates (assertionMethod key,
// ML-DSA-44) rather than as an interactive authentication.
export async function issuePresentation(presentation, { verificationMethod, created, sign, cryptosuite = CERTIFICATE_CRYPTOSUITE }) {
  const { proof, ...unsecured } = presentation;
  return { ...unsecured, proof: await createProof(unsecured, { verificationMethod, created, sign, cryptosuite }) };
}

export async function verifyWhoisPresentation(vp, { did, resolveDid, now = new Date() }) {
  const fail = (reason) => ({ verified: false, reason });
  try {
    if (!vp || typeof vp !== 'object' || Array.isArray(vp)) return fail('not a presentation');
    const { proof, ...unsecured } = vp;
    if (!Array.isArray(vp['@context']) || vp['@context'][0] !== 'https://www.w3.org/ns/credentials/v2') return fail('not a VC 2.0 presentation');
    if (!Array.isArray(vp.type) || !vp.type.includes('VerifiablePresentation')) return fail('not a verifiable presentation');
    const holder = typeof vp.holder === 'string' ? vp.holder : vp.holder?.id;
    if (holder !== did) return fail('the presentation is not held by this DID');
    if (!proof || Array.isArray(proof) || typeof proof !== 'object') return fail('exactly one proof is required');
    if (typeof proof.verificationMethod !== 'string' || !proof.verificationMethod.startsWith(`${did}#`)) return fail('the presentation is not signed by this DID');
    if (proof.proofPurpose !== 'assertionMethod') return fail('proof purpose must be assertionMethod');
    const didDocument = await resolveDid(did);
    if (!didDocument) return fail('DID is deactivated or cannot be resolved');
    const method = (didDocument.verificationMethod || []).find((m) => m.id === proof.verificationMethod);
    if (!method || method.type !== 'Multikey') return fail('signing key is not in the DID document');
    if (!(didDocument.assertionMethod || []).some((a) => (typeof a === 'string' ? a : a?.id) === method.id)) return fail('signing key is not an assertion key');
    if (proof.cryptosuite !== CERTIFICATE_CRYPTOSUITE || parseMultikey(method.publicKeyMultibase).algorithm !== CERTIFICATE_KEY_ALGORITHM) {
      return fail('the presentation must carry a post-quantum ML-DSA-44 signature');
    }
    if (!await verifyProof(unsecured, proof, multikeyToPublicKey(method.publicKeyMultibase))) return fail('signature does not match the content');
    const credentials = Array.isArray(vp.verifiableCredential) ? vp.verifiableCredential : vp.verifiableCredential ? [vp.verifiableCredential] : [];
    if (!credentials.length) return fail('the presentation contains no credential');
    for (const [i, vc] of credentials.entries()) {
      const result = await verifyCredential(vc, { resolveDid, now });
      if (!result.verified) return fail(`credential ${i + 1}: ${result.reason}`);
    }
    const subjects = credentials.flatMap((vc) => (Array.isArray(vc.credentialSubject) ? vc.credentialSubject : [vc.credentialSubject]));
    if (!subjects.some((s) => s?.id === did)) return fail('no credential has the DID as its subject');
    return { verified: true, holder: did, credentials };
  } catch (error) {
    return fail(error instanceof ResolutionError ? `DID failed verification (${error.message})` : 'presentation could not be verified');
  }
}
