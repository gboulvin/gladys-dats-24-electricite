// -----------------------------------------------------------------------------
// Price source and price maths.
//
// DATS 24 publishes no open API for its dynamic contract. What drives the
// price is the Belgian day-ahead market: the integration reads those spot
// prices from the free Energy-Charts API (Fraunhofer ISE, no account, no key)
// and applies the user's own contract terms (margin, network costs, VAT).
// The result is an ESTIMATE of the all-in price, never the invoice.
// -----------------------------------------------------------------------------

const API_URL = 'https://api.energy-charts.info/price';
const BIDDING_ZONE = 'BE';
const DAY_MS = 24 * 3600 * 1000;
export const TIMEZONE = 'Europe/Brussels';

// Price levels, from the user's two thresholds.
export const LEVELS = { CHEAP: 'cheap', NORMAL: 'normal', EXPENSIVE: 'expensive' };

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * Read the spot price slots around `now` (yesterday to the day after
 * tomorrow, UTC days: the API serves the day-ahead as soon as it is published).
 * Resolves `[{ start, end, spot }]`, times in ms and `spot` in EUR/MWh,
 * sorted by start. Slots without a price are dropped.
 */
export async function fetchSpotSlots(now = Date.now()) {
  const url = `${API_URL}?bzn=${BIDDING_ZONE}&start=${isoDay(now - DAY_MS)}&end=${isoDay(now + 2 * DAY_MS)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) {
    throw new Error(`Energy-Charts answered HTTP ${response.status}`);
  }
  return parseSpotSlots(await response.json());
}

/**
 * Turn the API payload (`unix_seconds` and `price`, same length) into slots.
 * A slot lasts until the next one starts; the last one lasts as long as the
 * previous one (15 minutes or one hour, depending on the market product).
 */
export function parseSpotSlots(payload) {
  const times = payload?.unix_seconds;
  const prices = payload?.price;
  if (!Array.isArray(times) || !Array.isArray(prices) || times.length !== prices.length) {
    throw new Error('Unexpected answer from the price service');
  }
  const slots = [];
  for (let i = 0; i < times.length; i += 1) {
    if (typeof prices[i] !== 'number' || !Number.isFinite(prices[i])) {
      continue;
    }
    const start = times[i] * 1000;
    const next = i + 1 < times.length ? times[i + 1] * 1000 : null;
    const previousLength =
      slots.length > 0 ? slots[slots.length - 1].end - slots[slots.length - 1].start : 3600_000;
    slots.push({ start, end: next ?? start + previousLength, spot: prices[i] });
  }
  return slots.sort((a, b) => a.start - b.start);
}

/**
 * All-in price per kWh (EUR) from a spot price (EUR/MWh): the spot, plus the
 * supplier margin and the network costs (ct/kWh), then the VAT.
 */
export function retailPrice(spot, config) {
  const net = spot / 1000 + (config.supplier_margin + config.network_costs) / 100;
  return round(net * (1 + config.vat / 100));
}

const round = (value) => Math.round(value * 1e5) / 1e5;

/** The slot containing `now`, the one after it, or `undefined`. */
export function currentAndNext(slots, now = Date.now()) {
  const index = slots.findIndex((slot) => slot.start <= now && now < slot.end);
  if (index === -1) {
    return { current: undefined, next: undefined };
  }
  const next = slots[index + 1];
  // A gap in the data is not a "next" slot.
  return {
    current: slots[index],
    next: next && next.start === slots[index].end ? next : undefined,
  };
}

/** Level of a price (EUR/kWh) against the two thresholds in ct/kWh. */
export function levelOf(price, config) {
  if (price * 100 <= config.cheap_threshold) {
    return LEVELS.CHEAP;
  }
  if (price * 100 >= config.expensive_threshold) {
    return LEVELS.EXPENSIVE;
  }
  return LEVELS.NORMAL;
}

/**
 * Cheapest window of `hours` consecutive hours that starts from `now` on and
 * ends within the known data. Resolves `{ start, end, average }` (average in
 * EUR/kWh) or `undefined` when the data does not cover that long.
 */
export function cheapestWindow(slots, config, hours, now = Date.now()) {
  const span = hours * 3600_000;
  const future = slots.filter((slot) => slot.end > now);
  let best;
  for (let i = 0; i < future.length; i += 1) {
    const start = Math.max(future[i].start, now);
    let cursor = start;
    let sum = 0;
    for (let j = i; j < future.length && cursor < start + span; j += 1) {
      if (future[j].start !== cursor && j !== i) {
        break;
      }
      const to = Math.min(future[j].end, start + span);
      sum += retailPrice(future[j].spot, config) * (to - cursor);
      cursor = to;
    }
    if (cursor < start + span) {
      break; // not enough data left from here on, nor from later starts
    }
    const average = sum / span;
    if (!best || average < best.average) {
      best = { start, end: start + span, average: round(average) };
    }
  }
  return best;
}
