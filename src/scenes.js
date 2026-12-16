// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed by the same
// `key`. They never fire a scene event (a scene bound to it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { dynamicPrice, getSnapshot } from './devices/dynamicPrice.js';
import { cheapestWindow } from './prices.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the market again and publish the prices now.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const snapshot = await getSnapshot(config, { force: true });
    await dynamicPrice.onPoll(gladys, config, { notify: false });
    return {
      price: snapshot.price ?? null,
      level: snapshot.level ?? 'unknown',
    };
  },

  // Find the cheapest run of `hours` consecutive hours in the known data (up
  // to the end of tomorrow's prices): the scene starts a heater or a charger.
  async find_cheapest_window(gladys, { fields, config }) {
    logger.info(`Scene action find_cheapest_window <- ${fields.hours} h`);
    const hours = Number(fields.hours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      throw new Error('hours must be between 1 and 24');
    }
    const { slots } = await getSnapshot(config);
    const window = cheapestWindow(slots, config, hours);
    if (!window) {
      return { found: false, start: '', starts_in_minutes: 0, average_price: 0 };
    }
    return {
      found: true,
      start: new Date(window.start).toISOString(),
      starts_in_minutes: Math.max(0, Math.round((window.start - Date.now()) / 60_000)),
      average_price: window.average,
    };
  },
};
