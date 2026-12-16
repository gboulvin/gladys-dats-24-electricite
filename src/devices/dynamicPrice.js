// -----------------------------------------------------------------------------
// Device type: DYNAMIC PRICE
// One virtual device carrying the all-in electricity price of the dynamic
// contract: the price of the current slot and of the next one, in EUR/kWh.
// Read-only, refreshed by polling, and a scene trigger fires when the price
// level (cheap / normal / expensive) changes.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { currentAndNext, fetchSpotSlots, levelOf, retailPrice } from '../prices.js';

const DEVICE_TYPE = 'dynamic-price';
const logger = createLogger({ name: DEVICE_TYPE });

// Stable id of the price series: the Belgian day-ahead market, forever.
const PLATFORM_DEVICE_ID = 'be-day-ahead';

const FEATURE = { PRICE: 'price', NEXT_PRICE: 'next-price' };

// Scene trigger key, as declared in the manifest `scene_triggers` field.
export const PRICE_LEVEL_TRIGGER = 'price_level_changed';

// The spot slots are re-read at most this often (the day-ahead prices of
// tomorrow appear in the early afternoon).
const CACHE_MS = 30 * 60 * 1000;

const state = { slots: [], fetchedAt: 0, level: undefined };

/** Forget everything read so far (tests). */
export function resetPriceState() {
  state.slots = [];
  state.fetchedAt = 0;
  state.level = undefined;
}

/**
 * The spot slots, from the cache or freshly read. `force` skips the cache.
 */
export async function loadSlots({ force = false, now = Date.now() } = {}) {
  const stale = now - state.fetchedAt > CACHE_MS || !currentAndNext(state.slots, now).current;
  if (force || stale) {
    state.slots = await fetchSpotSlots(now);
    state.fetchedAt = now;
  }
  return state.slots;
}

/**
 * The current price picture, for the device, the scene actions and the widget.
 * Resolves `{ slots, current, next, price, nextPrice, level }` (prices in
 * EUR/kWh, `undefined` while the market data does not cover `now`).
 */
export async function getSnapshot(config, { force = false, now = Date.now() } = {}) {
  const slots = await loadSlots({ force, now });
  const { current, next } = currentAndNext(slots, now);
  const price = current && retailPrice(current.spot, config);
  const nextPrice = next && retailPrice(next.spot, config);
  return {
    slots,
    current,
    next,
    price,
    nextPrice,
    level: price === undefined ? undefined : levelOf(price, config),
  };
}

export const dynamicPrice = {
  key: DEVICE_TYPE,

  sceneTriggers: [PRICE_LEVEL_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const priceFeature = (key, name) => ({
      name,
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
      type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.EURO,
      min: -1,
      max: 10,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
    return {
      name: 'DATS 24 dynamic price',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(FEATURE.PRICE, 'Current price (EUR/kWh)'),
        priceFeature(FEATURE.NEXT_PRICE, 'Next price (EUR/kWh)'),
      ],
    };
  },

  // Manifest action: the button of the Configuration screen.
  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection -> live request to the price service');
      const { price, level } = await getSnapshot(config, { force: true });
      if (price === undefined) {
        return {
          en: 'The price service answered, but has no price for now.',
          fr: "Le service de prix a répondu, mais n'a pas de prix pour le moment.",
          de: 'Der Preisdienst hat geantwortet, hat aber derzeit keinen Preis.',
          es: 'El servicio de precios respondió, pero no tiene precio por ahora.',
        };
      }
      const text = `${(price * 100).toFixed(2)} ct/kWh (${level})`;
      return {
        en: `Price service OK: ${text} right now.`,
        fr: `Service de prix OK : ${text} actuellement.`,
        de: `Preisdienst OK: aktuell ${text}.`,
        es: `Servicio de precios OK: ${text} ahora mismo.`,
      };
    },
  },

  /**
   * Publish the prices. `notify` fires the level trigger when the level
   * changed since the last poll; a refresh asked by a scene action or a widget
   * passes `false`, so an action never feeds a scene that could loop.
   */
  async onPoll(gladys, config, { notify = true } = {}) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const { price, nextPrice, level } = await getSnapshot(config);
    if (price === undefined) {
      logger.warn('No spot price covers the current time');
      return;
    }
    const states = [{ device_feature_external_id: ids.feature(FEATURE.PRICE), state: price }];
    if (nextPrice !== undefined) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.NEXT_PRICE),
        state: nextPrice,
      });
    }
    await gladys.publishStates(states);

    if (!notify) {
      return;
    }
    // Only the poll moves the remembered level: a change seen first by a
    // refresh action is still announced by the next poll.
    const previous = state.level;
    state.level = level;
    if (previous !== undefined && previous !== level) {
      logger.info(`Price level ${previous} -> ${level}`);
      await gladys.publishSceneEvent(PRICE_LEVEL_TRIGGER, {
        level,
        previous_level: previous,
        price,
        next_price: nextPrice ?? null,
      });
    }
  },
};
