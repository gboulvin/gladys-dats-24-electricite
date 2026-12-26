// -----------------------------------------------------------------------------
// Dashboard widget: the current price, its level, the next price, the cheapest
// hours and a curve of the coming hours, with a refresh button.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { dynamicPrice, getSnapshot } from './devices/dynamicPrice.js';
import { LEVELS, TIMEZONE, cheapestWindow, retailPrice } from './prices.js';

const logger = createLogger({ name: 'widgets' });

export const PRICE_WIDGET = 'dynamic_price';
const ACTIONS = { REFRESH: 'refresh' };

const LEVEL_STATUS = {
  [LEVELS.CHEAP]: {
    value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [LEVELS.NORMAL]: {
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  [LEVELS.EXPENSIVE]: {
    value: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
    color: WIDGET_COLORS.DANGER,
  },
};

const ct = (price) => `${(price * 100).toFixed(2)} ct/kWh`;
// Built once: an Intl formatter holds native memory the GC does not see, so
// creating one at every call grows the container's memory.
const CLOCK_FORMATTER = new Intl.DateTimeFormat('fr-BE', {
  timeZone: TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const clock = (ms) => CLOCK_FORMATTER.format(new Date(ms));

const HORIZON_MS = 24 * 3600_000;
// A chart takes up to 300 points: keep one point per slot over the next 24 h.
function curve(slots, config, now) {
  return slots
    .filter((slot) => slot.end > now && slot.start < now + HORIZON_MS)
    .slice(0, 300)
    .map((slot) => ({
      t: new Date(Math.max(slot.start, now)).toISOString(),
      v: Math.round(retailPrice(slot.spot, config) * 1e4) / 1e4,
    }));
}

export const WIDGETS = {
  [PRICE_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PRICE_WIDGET}`);
      const now = Date.now();
      const { slots, nextPrice, next, level } = await getSnapshot(config, { now });
      const priceFeature = dynamicPrice
        .buildDevice(gladys, config)
        .features.find((feature) => feature.category === DEVICE_FEATURE_CATEGORIES.CURRENCY);
      const window = cheapestWindow(slots, config, 1, now);
      const items = [];
      if (level) {
        items.push({
          label: {
            en: 'Price level',
            fr: 'Niveau de prix',
            de: 'Preisniveau',
            es: 'Nivel de precio',
          },
          icon: 'trending-up',
          ...LEVEL_STATUS[level],
        });
      }
      if (nextPrice !== undefined) {
        items.push({
          label: {
            en: `Next price (${clock(next.start)})`,
            fr: `Prix suivant (${clock(next.start)})`,
            de: `Nächster Preis (${clock(next.start)})`,
            es: `Precio siguiente (${clock(next.start)})`,
          },
          icon: 'clock',
          value: ct(nextPrice),
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      if (window) {
        items.push({
          label: {
            en: 'Cheapest hour',
            fr: 'Heure la moins chère',
            de: 'Günstigste Stunde',
            es: 'Hora más barata',
          },
          icon: 'sunrise',
          value: `${clock(window.start)} (${ct(window.average)})`,
          color: WIDGET_COLORS.SUCCESS,
        });
      }
      const points = curve(slots, config, now);
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Electricity price',
              fr: "Prix de l'électricité",
              de: 'Strompreis',
              es: 'Precio electricidad',
            },
            icon: 'zap',
            device_feature: priceFeature.external_id,
          },
          ...(items.length > 0 ? [{ type: 'status', items }] : []),
          ...(points.length > 1
            ? [
                {
                  type: 'chart',
                  series: [{ points }],
                  unit: '€/kWh',
                  now_marker: true,
                },
              ]
            : []),
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICE_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await getSnapshot(config, { force: true });
        await dynamicPrice.onPoll(gladys, config, { notify: false });
        return {
          en: 'Prices refreshed.',
          fr: 'Prix rafraîchis.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config changed, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
