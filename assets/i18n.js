// German / English presentation layer for refurbished.maghoul.com.
// Pages mark text with data-i18n="key" (textContent) or
// data-i18n-attr="placeholder:key;aria-label:key". Text only, never HTML.
// The choice is kept in localStorage (no cookies) and can be forced with ?lang=de|en.

export const LANGS = ['de', 'en'];
const STORE_KEY = 'rbm-lang';

export const STRINGS = {
  en: {
    skip: 'Skip to content',
    langLabel: 'Language',
    brandSubHome: 'Certified refurbishment',
    brandSubVerify: 'Certificate verification',
    homeLabel: 'Refurbished by Maghoul home',
    footLeft: 'Refurbished by Maghoul · individually restored DualSense controllers',
    footHome: 'Independent workshop, not affiliated with Sony Interactive Entertainment. No tracking, no cookies.',
    footVerify: 'Verification runs in your browser. No tracking, no cookies.',
    mirrorNote: 'Independent copy of refurbished.maghoul.com, kept on GitHub so certificates stay verifiable even if the main site is unavailable.',

    eyebrow: 'Restored by hand · tested · signed',
    heroA: 'Every controller,',
    heroB: 'accounted for.',
    lede: 'Each controller we restore leaves the workshop with a digitally signed certificate: what was done, how it tested at final inspection, and the serial number it belongs to. Enter the number printed under the QR code to verify yours.',
    certLabel: 'Certificate number',
    verifyBtn: 'Verify',
    lookupHint: 'Enter the number printed under the QR code, for example RBM-7K3Q-9XWM.',
    dropTitle: 'Saved a copy of your certificate?',
    dropText: 'Drop the PDF here, or choose it, to check it. The file is checked in your browser and never uploaded.',
    dropBtn: 'Choose file',
    dropChecking: 'Reading the file…',
    dropNoCert: 'No certificate was found in this file. Use the PDF you saved from the verification page.',
    step1k: '01 · SIGNED AT THE BENCH',
    step1h: 'Tested, then signed',
    step1p: 'After the final inspection, the results read from the controller and our record of the work are signed with our private key as a W3C Verifiable Credential.',
    step2k: '02 · ANCHORED TO THIS DOMAIN',
    step2h: 'An identity you can check',
    step2a: 'Our public key lives in a tamper-evident',
    step2b: 'identity log on refurbished.maghoul.com. Every version of it is hash-chained and signed.',
    step3k: '03 · VERIFIED IN YOUR BROWSER',
    step3h: 'Nothing taken on trust',
    step3p: 'Your browser checks the signature itself. If a single character of a certificate has been changed, or someone else signed it, verification fails.',
    issuerTitle: 'Issuer identity',
    loading: 'Loading…',
    issuerChecking: 'Checking the identity log…',
    viewLog: 'View the identity log',
    issuerOk: 'Identity log verified in your browser · version {v} · created {date}.',
    unavailable: 'Unavailable',
    issuerBad: 'The identity log could not be verified right now.',

    verifyAnother: 'Verify another',
    verifyAnotherCert: 'Verify another certificate',
    checkingTitle: 'Checking certificate…',
    checkingReason: 'Verifying the signature against the issuer’s identity log.',
    techSummary: 'How this was verified',
    techA: 'This page loaded the certificate and the issuer’s',
    techB: 'identity log, checked the log’s hash chain and signatures, then checked the certificate’s post-quantum ML-DSA-44 signature (FIPS 204; W3C Data Integrity, mldsa44-jcs-2024) in your browser. Changing any character of the signed content makes this check fail.',
    rawLink: 'Download the signed certificate (JSON)',
    logLink: 'Issuer identity log',
    simBanner: 'Demonstration certificate. Its test results were produced by the simulator, not measured on a real controller. It shows how verification works and does not describe a product for sale.',
    englishOnly: 'This certificate was issued in English; its signed text is shown exactly as issued.',
    certNo: 'Certificate no.',
    certKicker: 'Certificate of Refurbishment',
    stamp: 'Demonstration · simulated test data',
    hRefurb: 'The refurbishment',
    hWork: 'Work carried out',
    hBattery: 'Battery',
    hGrade: 'Cosmetic grade',
    hNotes: 'Notes',
    hBench: 'Bench checks',
    hFinal: 'Final inspection',
    hMeasure: 'Measurements',
    qrTitle: 'Scan to verify authenticity',
    qrText: 'The signature is checked against the issuer identity published at refurbished.maghoul.com.',
    qrMirror: 'Also verifiable at',
    qrLabel: 'QR code linking to this verification page',
    issued: 'Issued',
    signedWith: 'Digitally signed (post-quantum ML-DSA-44)',
    fine: 'Refurbished by Maghoul is an independent workshop, not affiliated with or endorsed by Sony Interactive Entertainment. “DualSense” and “PlayStation” are trademarks of Sony Interactive Entertainment Inc. Results describe this controller at its final inspection on the date shown.',
    printBtn: 'Print certificate',
    saveBtn: 'Save a copy (PDF)',
    pdfName: 'Certificate-{id}.pdf',

    'result.pass': 'Pass',
    'result.fail': 'Fail',
    'result.not_tested': 'Not tested',
    'source.hardware': 'Read from the controller',
    'source.hardware-operator': 'Tested on the controller over USB; pass or fail judged by the technician.',
    'source.operator': 'Checked by hand by the technician.',
    'source.inventory': 'Workshop record',
    'source.simulated': 'Simulated (demonstration only)',
    'housing.original': 'Original housing · serials match',
    'housing.sony_swapped': 'Genuine Sony housing from another controller',
    'housing.aftermarket': 'Aftermarket housing',
    'housing.unverified': 'Recorded from the back label',
    'housing.unknown': 'Not recorded',
    'test.usb': 'USB connector',
    'test.buttons': 'Buttons and triggers',
    'test.trackpad': 'Touchpad',
    'test.imu': 'Motion sensors',
    'test.adaptive': 'Adaptive triggers',
    'test.haptic': 'Haptic feedback',
    'test.lights': 'Lights',
    'test.speaker': 'Speaker',
    'test.headphone': 'Headphone jack',
    'test.microphone': 'Microphone',
    'check.bluetooth': 'Bluetooth pairing and wireless play',
    'check.charging': 'Charges to full',
    'check.gameplay': 'Gameplay check',
    'check.housing': 'Housing, screws and cleaning',
    'measure.left-circularity': 'Left stick circularity error',
    'measure.left-centre': 'Left stick centre offset at rest',
    'measure.right-circularity': 'Right stick circularity error',
    'measure.right-centre': 'Right stick centre offset at rest',
    'grade.Like New': 'Like New',
    'grade.Very Good': 'Very Good',
    'grade.Good': 'Good',
    'grade.Acceptable': 'Acceptable',

    idElectronic: 'Electronic serial',
    idHousing: 'Housing serial',
    idUnit: 'Workshop unit',
    idUnitNote: 'Workshop reference inside the battery bay',
    idBoard: 'Board revision',
    idFirmware: 'Firmware',
    idCompleted: 'Refurbishment completed',
    productFallback: 'Game controller',
    board: 'Board {b}',
    batteryBarcode: 'Battery barcode {code}.',
    resultsSummary: '{p} passed · {f} failed · {n} not tested.',
    testedWith: 'Tested {date} with {tool}.',
    toolFallback: 'the diagnostic tool',
    measureSrc: 'Measured from the controller’s own stick readings. Lower is better; new controllers typically measure a few percent.',
    benchSrc: 'Checked by hand by the technician.',

    notFoundTitle: 'Certificate not found',
    badAddress: 'This address does not contain a valid certificate number.',
    notPublished: 'No certificate {id} has been published. Check the number printed under the QR code. New certificates appear here a few minutes after issue.',
    invalidTitle: 'Not a valid certificate',
    invalidTail: 'Do not rely on this document.',
    'reason.number_mismatch': 'The certificate number inside the document does not match this address.',
    'reason.foreign_issuer': 'This certificate was not issued by Refurbished by Maghoul.',
    'reason.unreadable': 'The certificate file could not be read.',
    'reason.bad_signature': 'The signature does not match the content: it was changed after signing, or not signed by us.',
    'reason.network': 'The certificate could not be checked. Please try again later.',
    'reason.no_file': 'No certificate file was found. Go back and choose your saved PDF again.',
    withdrawnTitle: 'Certificate withdrawn',
    withdrawnReason: 'This copy carries a valid signature, but the issuer no longer publishes certificate {id}: it has been withdrawn. Do not rely on it.',
    verifiedTitle: 'Authentic certificate',
    verifiedSimTitle: 'Authentic demonstration certificate',
    verifiedReason: 'Issued by Refurbished by Maghoul. The content below is exactly what was signed; nothing has been changed since.',
    verifiedFileReason: 'Checked from the file you chose. The content below is exactly what was signed; nothing has been changed since.',
    chkCertificate: 'Certificate',
    chkIssuer: 'Issuer',
    chkIdentity: 'Issuer identity',
    chkIdentityValue: '{did} — identity log verified (version {v})',
    chkSigned: 'Signed',
    chkEvidence: 'Evidence',
    chkSource: 'Checked from',
    chkSourceFile: 'Your saved copy (checked in your browser)',
    evidenceHw: 'Measured on the controller at final inspection',
    evidenceSim: 'Simulated test data (demonstration)',
    docTitle: '{id} · Certificate of Refurbishment · Refurbished by Maghoul',
  },
  de: {
    skip: 'Zum Inhalt springen',
    langLabel: 'Sprache',
    brandSubHome: 'Zertifizierte Generalüberholung',
    brandSubVerify: 'Zertifikatsprüfung',
    homeLabel: 'Refurbished by Maghoul Startseite',
    footLeft: 'Refurbished by Maghoul · einzeln generalüberholte DualSense-Controller',
    footHome: 'Unabhängige Werkstatt, nicht mit Sony Interactive Entertainment verbunden. Kein Tracking, keine Cookies.',
    footVerify: 'Die Prüfung läuft in Ihrem Browser. Kein Tracking, keine Cookies.',
    mirrorNote: 'Unabhängige Kopie von refurbished.maghoul.com auf GitHub, damit Zertifikate auch dann prüfbar bleiben, wenn die Hauptseite nicht erreichbar ist.',

    eyebrow: 'Von Hand aufbereitet · geprüft · signiert',
    heroA: 'Jeder Controller,',
    heroB: 'lückenlos dokumentiert.',
    lede: 'Jeder Controller, den wir aufbereiten, verlässt die Werkstatt mit einem digital signierten Zertifikat: was gemacht wurde, wie er bei der Endkontrolle abgeschnitten hat und zu welcher Seriennummer es gehört. Geben Sie die Nummer unter dem QR-Code ein, um Ihr Zertifikat zu prüfen.',
    certLabel: 'Zertifikatsnummer',
    verifyBtn: 'Prüfen',
    lookupHint: 'Geben Sie die Nummer unter dem QR-Code ein, zum Beispiel RBM-7K3Q-9XWM.',
    dropTitle: 'Kopie Ihres Zertifikats gespeichert?',
    dropText: 'Ziehen Sie die PDF-Datei hierher oder wählen Sie sie aus, um sie zu prüfen. Die Datei wird in Ihrem Browser geprüft und nie hochgeladen.',
    dropBtn: 'Datei auswählen',
    dropChecking: 'Datei wird gelesen…',
    dropNoCert: 'In dieser Datei wurde kein Zertifikat gefunden. Verwenden Sie die PDF-Datei, die Sie auf der Prüfseite gespeichert haben.',
    step1k: '01 · AN DER WERKBANK SIGNIERT',
    step1h: 'Erst geprüft, dann signiert',
    step1p: 'Nach der Endkontrolle werden die vom Controller ausgelesenen Ergebnisse und unser Arbeitsprotokoll mit unserem privaten Schlüssel als W3C Verifiable Credential signiert.',
    step2k: '02 · AN DIESE DOMAIN GEBUNDEN',
    step2h: 'Eine überprüfbare Identität',
    step2a: 'Unser öffentlicher Schlüssel steht in einem manipulationssicheren',
    step2b: 'Identitätsprotokoll auf refurbished.maghoul.com. Jede Version ist per Hash verkettet und signiert.',
    step3k: '03 · IN IHREM BROWSER GEPRÜFT',
    step3h: 'Nichts muss geglaubt werden',
    step3p: 'Ihr Browser prüft die Signatur selbst. Wurde auch nur ein Zeichen eines Zertifikats verändert oder hat es jemand anderes signiert, schlägt die Prüfung fehl.',
    issuerTitle: 'Identität des Ausstellers',
    loading: 'Wird geladen…',
    issuerChecking: 'Identitätsprotokoll wird geprüft…',
    viewLog: 'Identitätsprotokoll ansehen',
    issuerOk: 'Identitätsprotokoll in Ihrem Browser geprüft · Version {v} · erstellt am {date}.',
    unavailable: 'Nicht verfügbar',
    issuerBad: 'Das Identitätsprotokoll konnte gerade nicht geprüft werden.',

    verifyAnother: 'Weiteres prüfen',
    verifyAnotherCert: 'Weiteres Zertifikat prüfen',
    checkingTitle: 'Zertifikat wird geprüft…',
    checkingReason: 'Die Signatur wird mit dem Identitätsprotokoll des Ausstellers abgeglichen.',
    techSummary: 'So wurde geprüft',
    techA: 'Diese Seite hat das Zertifikat und das',
    techB: 'Identitätsprotokoll des Ausstellers geladen, dessen Hash-Kette und Signaturen geprüft und anschließend die quantensichere ML-DSA-44-Signatur des Zertifikats (FIPS 204; W3C Data Integrity, mldsa44-jcs-2024) in Ihrem Browser geprüft. Wird auch nur ein Zeichen des signierten Inhalts geändert, schlägt diese Prüfung fehl.',
    rawLink: 'Signiertes Zertifikat herunterladen (JSON)',
    logLink: 'Identitätsprotokoll des Ausstellers',
    simBanner: 'Demonstrationszertifikat. Die Testergebnisse stammen aus dem Simulator und wurden nicht an einem echten Controller gemessen. Es zeigt, wie die Prüfung funktioniert, und beschreibt kein Produkt, das verkauft wird.',
    englishOnly: 'Dieses Zertifikat wurde auf Englisch ausgestellt; der signierte Text wird genau so angezeigt, wie er ausgestellt wurde.',
    certNo: 'Zertifikat-Nr.',
    certKicker: 'Zertifikat der Generalüberholung',
    stamp: 'Demonstration · simulierte Testdaten',
    hRefurb: 'Die Generalüberholung',
    hWork: 'Durchgeführte Arbeiten',
    hBattery: 'Akku',
    hGrade: 'Optischer Zustand',
    hNotes: 'Hinweise',
    hBench: 'Prüfungen von Hand',
    hFinal: 'Endkontrolle',
    hMeasure: 'Messwerte',
    qrTitle: 'Scannen, um die Echtheit zu prüfen',
    qrText: 'Die Signatur wird mit der auf refurbished.maghoul.com veröffentlichten Identität des Ausstellers abgeglichen.',
    qrMirror: 'Auch prüfbar unter',
    qrLabel: 'QR-Code mit Link zu dieser Prüfseite',
    issued: 'Ausgestellt am',
    signedWith: 'Digital signiert (quantensicher, ML-DSA-44)',
    fine: 'Refurbished by Maghoul ist eine unabhängige Werkstatt und steht in keiner Verbindung zu Sony Interactive Entertainment. „DualSense“ und „PlayStation“ sind Marken der Sony Interactive Entertainment Inc. Die Ergebnisse beschreiben diesen Controller bei seiner Endkontrolle am angegebenen Datum.',
    printBtn: 'Zertifikat drucken',
    saveBtn: 'Kopie speichern (PDF)',
    pdfName: 'Zertifikat-{id}.pdf',

    'result.pass': 'Bestanden',
    'result.fail': 'Nicht bestanden',
    'result.not_tested': 'Nicht geprüft',
    'source.hardware': 'Vom Controller ausgelesen',
    'source.hardware-operator': 'Am Controller über USB getestet; Bewertung durch den Techniker.',
    'source.operator': 'Von Hand durch den Techniker geprüft.',
    'source.inventory': 'Werkstattprotokoll',
    'source.simulated': 'Simuliert (nur zur Demonstration)',
    'housing.original': 'Originalgehäuse · Seriennummern stimmen überein',
    'housing.sony_swapped': 'Originales Sony-Gehäuse eines anderen Controllers',
    'housing.aftermarket': 'Nachbaugehäuse',
    'housing.unverified': 'Vom Etikett auf der Rückseite übernommen',
    'housing.unknown': 'Nicht erfasst',
    'test.usb': 'USB-Anschluss',
    'test.buttons': 'Tasten und Trigger',
    'test.trackpad': 'Touchpad',
    'test.imu': 'Bewegungssensoren',
    'test.adaptive': 'Adaptive Trigger',
    'test.haptic': 'Haptisches Feedback',
    'test.lights': 'Beleuchtung',
    'test.speaker': 'Lautsprecher',
    'test.headphone': 'Kopfhöreranschluss',
    'test.microphone': 'Mikrofon',
    'check.bluetooth': 'Bluetooth-Kopplung und kabelloses Spielen',
    'check.charging': 'Lädt vollständig',
    'check.gameplay': 'Spieltest',
    'check.housing': 'Gehäuse, Schrauben und Reinigung',
    'measure.left-circularity': 'Rundlauffehler linker Stick',
    'measure.left-centre': 'Mittelpunktabweichung linker Stick in Ruhe',
    'measure.right-circularity': 'Rundlauffehler rechter Stick',
    'measure.right-centre': 'Mittelpunktabweichung rechter Stick in Ruhe',
    'grade.Like New': 'Wie neu',
    'grade.Very Good': 'Sehr gut',
    'grade.Good': 'Gut',
    'grade.Acceptable': 'Akzeptabel',

    idElectronic: 'Elektronische Seriennummer',
    idHousing: 'Gehäuse-Seriennummer',
    idUnit: 'Werkstattnummer',
    idUnitNote: 'Werkstattreferenz im Akkufach',
    idBoard: 'Platinenrevision',
    idFirmware: 'Firmware',
    idCompleted: 'Generalüberholung abgeschlossen',
    productFallback: 'Controller',
    board: 'Platine {b}',
    batteryBarcode: 'Akku-Barcode {code}.',
    resultsSummary: '{p} bestanden · {f} nicht bestanden · {n} nicht geprüft.',
    testedWith: 'Getestet am {date} mit {tool}.',
    toolFallback: 'dem Diagnosewerkzeug',
    measureSrc: 'Aus den Stick-Messwerten des Controllers ermittelt. Niedriger ist besser; neue Controller liegen typischerweise bei wenigen Prozent.',
    benchSrc: 'Von Hand durch den Techniker geprüft.',

    notFoundTitle: 'Zertifikat nicht gefunden',
    badAddress: 'Diese Adresse enthält keine gültige Zertifikatsnummer.',
    notPublished: 'Es wurde kein Zertifikat {id} veröffentlicht. Prüfen Sie die Nummer unter dem QR-Code. Neue Zertifikate erscheinen hier wenige Minuten nach der Ausstellung.',
    invalidTitle: 'Kein gültiges Zertifikat',
    invalidTail: 'Verlassen Sie sich nicht auf dieses Dokument.',
    'reason.number_mismatch': 'Die Zertifikatsnummer im Dokument passt nicht zu dieser Adresse.',
    'reason.foreign_issuer': 'Dieses Zertifikat wurde nicht von Refurbished by Maghoul ausgestellt.',
    'reason.unreadable': 'Die Zertifikatsdatei konnte nicht gelesen werden.',
    'reason.bad_signature': 'Die Signatur passt nicht zum Inhalt: Er wurde nach der Signatur verändert oder nicht von uns signiert.',
    'reason.network': 'Das Zertifikat konnte nicht geprüft werden. Bitte versuchen Sie es später erneut.',
    'reason.no_file': 'Es wurde keine Zertifikatsdatei gefunden. Gehen Sie zurück und wählen Sie Ihre gespeicherte PDF-Datei erneut aus.',
    withdrawnTitle: 'Zertifikat zurückgezogen',
    withdrawnReason: 'Diese Kopie trägt eine gültige Signatur, aber der Aussteller veröffentlicht das Zertifikat {id} nicht mehr: Es wurde zurückgezogen. Verlassen Sie sich nicht darauf.',
    verifiedTitle: 'Echtes Zertifikat',
    verifiedSimTitle: 'Echtes Demonstrationszertifikat',
    verifiedReason: 'Ausgestellt von Refurbished by Maghoul. Der Inhalt unten entspricht genau dem, was signiert wurde; seitdem wurde nichts verändert.',
    verifiedFileReason: 'Anhand der von Ihnen gewählten Datei geprüft. Der Inhalt unten entspricht genau dem, was signiert wurde; seitdem wurde nichts verändert.',
    chkCertificate: 'Zertifikat',
    chkIssuer: 'Aussteller',
    chkIdentity: 'Identität des Ausstellers',
    chkIdentityValue: '{did} — Identitätsprotokoll geprüft (Version {v})',
    chkSigned: 'Signiert',
    chkEvidence: 'Nachweis',
    chkSource: 'Geprüft anhand',
    chkSourceFile: 'Ihrer gespeicherten Kopie (in Ihrem Browser geprüft)',
    evidenceHw: 'Bei der Endkontrolle am Controller gemessen',
    evidenceSim: 'Simulierte Testdaten (Demonstration)',
    docTitle: '{id} · Zertifikat der Generalüberholung · Refurbished by Maghoul',
  },
};

export function chooseLanguage({ query = '', stored = null, browser = [] } = {}) {
  const forced = new URLSearchParams(query).get('lang');
  if (LANGS.includes(forced)) return forced;
  if (LANGS.includes(stored)) return stored;
  for (const tag of browser || []) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (LANGS.includes(base)) return base;
  }
  return 'en';
}

export function translate(lang, key, vars = {}) {
  const template = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}

export const locale = (lang) => (lang === 'de' ? 'de-DE' : 'en-GB');

// ---------------------------------------------------------------- browser only
let current = 'en';
const listeners = [];

export const lang = () => current;
export const t = (key, vars) => translate(current, key, vars);

function storedLanguage() {
  try { return localStorage.getItem(STORE_KEY); } catch { return null; }
}

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = t(node.dataset.i18n); });
  root.querySelectorAll('[data-i18n-attr]').forEach((node) => {
    for (const pair of node.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      node.setAttribute(attr, t(key));
    }
  });
  document.documentElement.lang = current;
  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === current));
  });
}

export function setLanguage(next, { remember = true } = {}) {
  if (!LANGS.includes(next)) return;
  current = next;
  if (remember) { try { localStorage.setItem(STORE_KEY, next); } catch { /* private mode */ } }
  // ?lang= in the address wins on reload, so keep it in step with the switch.
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', next);
    history.replaceState(history.state, '', url);
  }
  applyStatic();
  listeners.forEach((fn) => fn(current));
}

export function onLanguageChange(fn) { listeners.push(fn); }

export function initI18n() {
  current = chooseLanguage({ query: location.search, stored: storedLanguage(), browser: navigator.languages || [navigator.language] });
  applyStatic();
  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => setLanguage(button.dataset.lang));
  });
  document.documentElement.classList.remove('i18n-pending');
  return current;
}
