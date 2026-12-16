import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, DEVICE_BLUEPRINTS } from '../src/devices/index.js';
import { dynamicPrice, resetPriceState } from '../src/devices/dynamicPrice.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { PRICE_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const HOUR = 3600_000;
const config = normalizeConfig({ cheap_threshold: 10, expensive_threshold: 30 });

// Hourly spot prices (EUR/MWh) from the start of the current UTC day, 3 days.
const dayStart = Math.floor(Date.now() / (24 * HOUR)) * 24 * HOUR;
let spots;

function mockApi(t) {
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      unix_seconds: spots.map((_, i) => (dayStart - 24 * HOUR + i * HOUR) / 1000),
      price: spots,
    }),
  }));
}

beforeEach(() => {
  resetPriceState();
  // 72 hours: everything normal (150 EUR/MWh -> ~15.9 ct/kWh).
  spots = Array.from({ length: 96 }, () => 150);
});

test('Gladys accepts the discovery payload, features carry their columns', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const feature of gladys.fake.discoveredDevices[0].features) {
    assert.ok(feature.name);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.equal(feature.read_only, true);
    assert.equal(feature.has_feedback, false);
  }
});

test('onPoll publishes the current and next price, without a trigger the first time', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  await dynamicPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.states.length, 2);
  assert.equal(gladys.fake.states[0].state, 0.15 * 1.06);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a level change fires price_level_changed once, and a refresh action never does', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  await dynamicPrice.onPoll(gladys, config);
  // Everything becomes cheap: 20 EUR/MWh -> 2.1 ct/kWh.
  spots = spots.map(() => 20);
  await SCENE_ACTIONS.refresh_prices(gladys, { config });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a scene event');
  await dynamicPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const event = gladys.fake.sceneEvents[0];
  assert.equal(event.key, 'price_level_changed');
  assert.equal(event.data.level, 'cheap');
  assert.equal(event.data.previous_level, 'normal');
  await dynamicPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'same level, no new event');
});

test('refresh_prices resolves the declared outputs', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.refresh_prices(gladys, { config });
  assert.equal(out.level, 'normal');
  assert.ok(out.price > 0);
});

test('find_cheapest_window returns the declared outputs, and refuses a bad duration', async (t) => {
  // Cheap block 5 hours from now, inside the known data.
  const nowIndex = Math.floor((Date.now() - (dayStart - 24 * HOUR)) / HOUR);
  spots = spots.map((v, i) => (i >= nowIndex + 5 && i < nowIndex + 8 ? 5 : v));
  mockApi(t);
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.find_cheapest_window(gladys, { fields: { hours: 2 }, config });
  assert.equal(out.found, true);
  assert.equal(new Date(out.start).getTime(), dayStart - 24 * HOUR + (nowIndex + 5) * HOUR);
  assert.ok(out.starts_in_minutes > 0);
  assert.ok(out.average_price < 0.1);
  const none = await SCENE_ACTIONS.find_cheapest_window(gladys, { fields: { hours: 24 }, config });
  assert.equal(typeof none.found, 'boolean');
  await assert.rejects(
    SCENE_ACTIONS.find_cheapest_window(gladys, { fields: { hours: 0 }, config }),
    /between 1 and 24/,
  );
});

test('the widget content is valid, and its tile references a published feature', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  const widget = WIDGETS[PRICE_WIDGET];
  const content = await widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = buildDiscoveredDevices(gladys, config).flatMap((d) =>
    d.features.map((f) => f.external_id),
  );
  const tile = content.components.find((c) => c.type === 'value');
  assert.ok(featureIds.includes(tile.device_feature));
  assert.ok(content.components.some((c) => c.type === 'chart'));
});

test('the refresh button works and an unknown action throws', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  const widget = WIDGETS[PRICE_WIDGET];
  const message = await widget.action(gladys, { actionKey: 'refresh', params: {}, config });
  assert.ok(message.en);
  assert.equal(gladys.fake.states.length, 2);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('the test_connection action reports the current price, and a service error', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  const message = await dynamicPrice.actions.test_connection(gladys, { config });
  assert.match(message.en, /ct\/kWh/);
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  await assert.rejects(dynamicPrice.actions.test_connection(gladys, { config }), /HTTP 503/);
});
