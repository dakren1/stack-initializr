import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MESSAGES } from "../core/engine/src/issues.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../src/i18n/${name}.json`, import.meta.url), "utf8"));
const en = read("en");
const translations = { es: read("es") };

function keys(value, prefix = "") {
  if (typeof value !== "object" || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

for (const [lang, dictionary] of Object.entries(translations)) {
  test(`${lang} has the same UI keys as en`, () => {
    const { issues, ...ui } = dictionary;
    assert.deepEqual(keys(ui).sort(), keys(en).sort());
    assert.equal(ui.about.items.length, en.about.items.length);
  });

  test(`${lang} translates every engine issue with the same placeholders`, () => {
    assert.deepEqual(Object.keys(dictionary.issues).sort(), Object.keys(MESSAGES).sort());
    for (const [code, text] of Object.entries(MESSAGES)) {
      assert.deepEqual(placeholders(dictionary.issues[code]), placeholders(text), code);
    }
  });
}
