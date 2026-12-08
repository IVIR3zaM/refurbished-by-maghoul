// Text-only language switching for the legal pages.
import { initI18n } from './i18n.js?v=c665c11140';

initI18n();
const local = ['localhost', '127.0.0.1', ''].includes(location.hostname);
document.querySelector('[data-slot="mirrorNote"]').hidden = location.hostname === 'refurbished.maghoul.com' || local;
