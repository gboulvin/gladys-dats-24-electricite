import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings and ignores garbage', () => {
  const config = normalizeConfig({ vat: '21', supplier_margin: '1.5', network_costs: 'abc' });
  assert.equal(config.vat, 21);
  assert.equal(config.supplier_margin, 1.5);
  assert.equal(config.network_costs, DEFAULT_CONFIG.network_costs);
});

test('a zero from the user is kept, not replaced by the default', () => {
  assert.equal(normalizeConfig({ vat: 0 }).vat, 0);
});
