// Visible text lives in src/i18n/; code only refers to it by key.
import en from "../i18n/en.json";
import es from "../i18n/es.json";
import languageNames from "../i18n/languages.json";

export const LANGUAGES = ["en", "es"];
export const DEFAULT_LANGUAGE = "en";
export { languageNames };

const dictionaries = { en, es };

export function dictionary(lang) {
  return dictionaries[lang] ?? dictionaries[DEFAULT_LANGUAGE];
}

// Home page URL of each language; the default one has no prefix.
export function homePath(lang) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return lang === DEFAULT_LANGUAGE ? `${base}/` : `${base}/${lang}/`;
}

export function fill(template, params) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key]));
}
