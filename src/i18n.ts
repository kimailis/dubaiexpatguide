/// <reference types="vite/client" />
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enUI from './locales/en/ui.json';
import { DUBAI_DISTRICTS } from './data';
import { EXTENDED_DISTRICTS } from './extendedData';
import { EXPAT_GUIDES } from './guideData';
import type { District } from './types';

export const languages = { en: 'English', ru: 'Русский', de: 'Deutsch', fr: 'Français', es: 'Español' };
export const districts = [...DUBAI_DISTRICTS, ...EXTENDED_DISTRICTS];

i18n.use(initReactI18next).init({
  resources: { en: { ui: enUI, data: { items: districts }, guide: { items: EXPAT_GUIDES } } },
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'ui',
  interpolation: { escapeValue: false },
});

const locales = import.meta.glob('./locales/{de,es,fr,ru}/*.json', { import: 'default' });
export async function switchLanguage(lang: string) {
  if (!Object.hasOwn(languages, lang)) return;
  if (!i18n.hasResourceBundle(lang, 'ui')) {
    const load = (name: string) => locales[`./locales/${lang}/${name}.json`]();
    // A stalled translation download must leave the language picker usable.
    let timeout: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Language request timed out')), 10_000);
    });
    const [ui, data, guide] = await Promise.race([
      Promise.all([load('ui'), load('data'), load('guide')]), deadline,
    ]).finally(() => clearTimeout(timeout));
    // Machine translation also altered Arabic names and other non-translatable fields.
    const localized = districts.map(d => {
      const entry = (data as District[]).find((item) => item.id === d.id);
      const companies = d.companies.map((company, index) => ({
        ...company, ...entry?.companies?.[index], name: company.name,
      }));
      return { ...d, ...entry, companies, arabicName: d.arabicName, avgRent: d.avgRent };
    });
    i18n.addResourceBundle(lang, 'data', { items: localized });
    i18n.addResourceBundle(lang, 'guide', { items: guide });
    i18n.addResourceBundle(lang, 'ui', ui);
  }
  await i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
}

export default i18n;
