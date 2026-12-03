import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager, Platform } from 'react-native';
import { storage } from '../lib/storage';
import ar from './ar.json';
import en from './en.json';

i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: getLocales()[0]?.languageCode === 'en' ? 'en' : 'ar',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

// Web flips immediately; native needs a restart for the new direction.
async function applyDirection(language) {
  const rtl = language === 'ar';
  if (Platform.OS === 'web') {
    if (globalThis.document) {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = language;
    }
    return;
  }
  I18nManager.allowRTL(rtl);
  if (I18nManager.isRTL !== rtl) {
    I18nManager.forceRTL(rtl);
    // guard against a restart loop where the direction cannot be changed
    if ((await storage.get('rtl_restart')) !== language) {
      await storage.set('rtl_restart', language);
      await reloadAppAsync();
    }
  }
}

export async function initLanguage() {
  const saved = await storage.get('language');
  if (saved) await i18n.changeLanguage(saved);
  await applyDirection(i18n.language);
}

export async function toggleLanguage() {
  const next = i18n.language === 'ar' ? 'en' : 'ar';
  await storage.set('language', next);
  await storage.remove('rtl_restart');
  await i18n.changeLanguage(next);
  await applyDirection(next);
}

// Database rows carry both name_ar and name_en.
export const localName = (row, prefix = 'name') => row[`${prefix}_${i18n.language}`];

export default i18n;
