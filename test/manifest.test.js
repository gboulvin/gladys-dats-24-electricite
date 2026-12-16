// Consistency checks between `gladys-assistant-integration.json` and the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEVICE_BLUEPRINTS, SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS } from '../src/widgets.js';
import { DEFAULT_CONFIG } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

const LANGUAGES = ['en', 'fr', 'de', 'es'];
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

// Every multi-language object of the manifest (label, description, placeholder...).
function collectTexts(node, path, found = []) {
  if (Array.isArray(node)) {
    node.forEach((child, i) => collectTexts(child, `${path}[${i}]`, found));
  } else if (node && typeof node === 'object') {
    if ('en' in node) {
      found.push([path, node]);
    } else {
      for (const [key, child] of Object.entries(node)) {
        collectTexts(child, `${path}.${key}`, found);
      }
    }
  }
  return found;
}

function minGladysVersion() {
  const match = manifest.gladys_version.match(/>=\s*(\d+)\.(\d+)\.(\d+)/);
  assert.ok(match, 'gladys_version must declare a minimum version');
  return match.slice(1).map(Number);
}

const isAtLeast = (version, required) => {
  for (let i = 0; i < required.length; i += 1) {
    if (version[i] !== required[i]) return version[i] > required[i];
  }
  return true;
};

test('every manifest action has a registered handler', () => {
  const handled = new Set(DEVICE_BLUEPRINTS.flatMap((bp) => Object.keys(bp.actions ?? {})));
  for (const action of manifest.actions ?? []) {
    assert.ok(handled.has(action.key), `manifest action "${action.key}" has no handler`);
  }
});

test('countries and capability fields require a recent enough Gladys', () => {
  assert.deepEqual(manifest.countries, ['BE']);
  assert.ok(isAtLeast(minGladysVersion(), [5, 3, 0]), 'countries requires >= 5.3.0');
  assert.deepEqual(manifest.transports, ['cloud']);
});

test('every scene_actions key has a handler, and vice versa', () => {
  const declared = keysOf(manifest.scene_actions);
  assert.ok(declared.length > 0);
  for (const key of declared) {
    assert.equal(typeof SCENE_ACTIONS[key], 'function', `scene action "${key}" has no handler`);
  }
  for (const key of Object.keys(SCENE_ACTIONS)) {
    assert.ok(declared.includes(key), `handler "${key}" is not declared`);
  }
});

test('every widgets key has a content handler, and vice versa', () => {
  const declared = keysOf(manifest.widgets);
  assert.ok(declared.length > 0);
  for (const key of declared) {
    assert.equal(typeof WIDGETS[key]?.get, 'function', `widget "${key}" has no handler`);
  }
  for (const key of Object.keys(WIDGETS)) {
    assert.ok(declared.includes(key), `widget "${key}" is not declared`);
  }
});

test('every scene trigger fired by the code is declared, and vice versa', () => {
  const declared = keysOf(manifest.scene_triggers);
  for (const key of SCENE_TRIGGER_KEYS) {
    assert.ok(declared.includes(key), `trigger "${key}" is fired but not declared`);
  }
  for (const key of declared) {
    assert.ok(SCENE_TRIGGER_KEYS.includes(key), `trigger "${key}" is never fired`);
  }
});

test('config_schema defaults stay consistent with DEFAULT_CONFIG', () => {
  for (const field of manifest.config_schema) {
    if (field.default !== undefined) {
      assert.equal(DEFAULT_CONFIG[field.key], field.default, `default of ${field.key}`);
    }
  }
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    assert.ok(keysOf(manifest.config_schema).includes(key), `${key} is not in config_schema`);
  }
});

test('the manifest version is the package version, and the image is tagged with it', () => {
  assert.equal(manifest.version, pkg.version);
  assert.ok(manifest.docker_image.endsWith(`:${manifest.version}`));
});

test('the catalog description holds 10 to 100 characters in the four languages', () => {
  for (const lang of LANGUAGES) {
    const text = manifest.description[lang];
    assert.ok(text, `description.${lang} is missing`);
    assert.ok(text.length >= 10 && text.length <= 100, `description.${lang}: ${text.length}`);
  }
});

test('every text of the manifest is written in en, fr, de and es', () => {
  const texts = collectTexts(manifest, 'manifest');
  assert.ok(texts.length > 20);
  for (const [path, text] of texts) {
    for (const lang of LANGUAGES) {
      assert.ok(
        typeof text[lang] === 'string' && text[lang].length > 0,
        `${path}.${lang} is missing`,
      );
    }
  }
});
