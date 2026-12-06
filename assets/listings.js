// Listing data is untrusted: accept only complete bilingual records and exact eBay HTTPS URLs.
const CERTIFICATE = /^RBM-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;
const bilingual = (value) => ['en', 'de'].every((key) => typeof value?.[key] === 'string' && value[key].trim() && value[key].length <= 180);

export function allowedListingUrl(value) {
  if (typeof value !== 'string' || !value.startsWith('https://www.ebay.de/') || /[\s\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.origin === 'https://www.ebay.de' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function validListings(data) {
  if (!Array.isArray(data)) return [];
  return data.filter((item) => item && /^DS-\d{4}$/.test(item.unit) &&
    bilingual(item.title) && bilingual(item.grade) && bilingual(item.colour) &&
    typeof item.certificate === 'string' && CERTIFICATE.test(item.certificate) && allowedListingUrl(item.url));
}

export function renderListings(container, data, { language, translate, certificateUrl }) {
  const doc = container.ownerDocument;
  const node = (tag, text, key) => {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (key) el.setAttribute('data-i18n', key);
    return el;
  };
  const items = validListings(data);
  container.replaceChildren();
  if (!items.length) {
    const empty = node('p', translate('listingsEmpty'), 'listingsEmpty');
    empty.setAttribute('class', 'listing-state');
    container.append(empty);
    return;
  }
  for (const item of items) {
    const card = node('article');
    card.setAttribute('class', 'listing-card');
    const title = node('h3', item.title[language]);
    const meta = node('p', translate('listingMeta', { unit: item.unit, grade: item.grade[language], colour: item.colour[language] }));
    meta.setAttribute('class', 'listing-meta');
    const links = node('div');
    links.setAttribute('class', 'listing-links');
    const ebay = node('a', translate('listingEbay'), 'listingEbay');
    ebay.setAttribute('class', 'text-link');
    ebay.setAttribute('href', allowedListingUrl(item.url));
    ebay.setAttribute('target', '_blank');
    ebay.setAttribute('rel', 'noopener noreferrer');
    const certificate = node('a', translate('listingCertificate'), 'listingCertificate');
    certificate.setAttribute('class', 'text-link');
    certificate.setAttribute('href', certificateUrl(item.certificate));
    links.append(ebay, certificate);
    card.append(title, meta, links);
    container.append(card);
  }
}
