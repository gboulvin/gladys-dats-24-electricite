import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS,
  cheapestWindow,
  currentAndNext,
  levelOf,
  parseSpotSlots,
  retailPrice,
} from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';

const HOUR = 3600_000;
const T0 = Date.UTC(2026, 0, 15, 0, 0, 0);
// 6 hourly slots from T0: 100, 50, 20, -10, 80, 120 EUR/MWh.
const payload = {
  unix_seconds: [0, 1, 2, 3, 4, 5].map((h) => (T0 + h * HOUR) / 1000),
  price: [100, 50, 20, -10, 80, 120],
};
const slots = parseSpotSlots(payload);
const config = normalizeConfig();

test('parseSpotSlots builds contiguous slots and drops missing prices', () => {
  assert.equal(slots.length, 6);
  assert.equal(slots[0].end, slots[1].start);
  assert.equal(slots[5].end - slots[5].start, HOUR, 'the last slot lasts like the previous');
  const withGap = parseSpotSlots({ unix_seconds: [0, 900], price: [null, 10] });
  assert.equal(withGap.length, 1);
  assert.throws(() => parseSpotSlots({}), /Unexpected answer/);
});

test('retailPrice applies margin, network costs and VAT', () => {
  // (0.10 EUR/kWh + 0.015 + 0.12) * 1.06 = 0.2491
  const price = retailPrice(100, { ...config, supplier_margin: 1.5, network_costs: 12, vat: 6 });
  assert.equal(price, 0.2491);
  assert.ok(retailPrice(-10, config) < 0, 'a negative spot price stays negative');
});

test('currentAndNext finds the slot of now and the one after', () => {
  const { current, next } = currentAndNext(slots, T0 + HOUR + 5);
  assert.equal(current.spot, 50);
  assert.equal(next.spot, 20);
  assert.equal(currentAndNext(slots, T0 + 10 * HOUR).current, undefined);
  assert.equal(currentAndNext(slots, T0 + 5 * HOUR + 1).next, undefined);
});

test('levelOf compares the price in ct/kWh with the thresholds', () => {
  assert.equal(levelOf(0.05, config), LEVELS.CHEAP);
  assert.equal(levelOf(0.2, config), LEVELS.NORMAL);
  assert.equal(levelOf(0.4, config), LEVELS.EXPENSIVE);
});

test('cheapestWindow picks the cheapest run, starting no earlier than now', () => {
  const two = cheapestWindow(slots, config, 2, T0);
  assert.equal(two.start, T0 + 2 * HOUR, '20 and -10 are the cheapest pair');
  assert.equal(two.end, T0 + 4 * HOUR);
  const late = cheapestWindow(slots, config, 1, T0 + 4 * HOUR + 30 * 60_000);
  assert.equal(late.start, T0 + 4 * HOUR + 30 * 60_000, 'starts now, in the middle of a slot');
  assert.equal(cheapestWindow(slots, config, 7, T0), undefined, 'not enough data');
});
