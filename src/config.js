// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Supplier margin and network costs, in ct/kWh excluding VAT: they are in
  // the user's contract, not public, so they start at zero.
  supplier_margin: 0,
  network_costs: 0,
  vat: 6, // % (residential electricity in Belgium)
  // Levels, in ct/kWh including VAT.
  cheap_threshold: 10,
  expensive_threshold: 30,
};

const numberOr = (value, fallback) => {
  const parsed = Number(value);
  return value === undefined || value === null || value === '' || !Number.isFinite(parsed)
    ? fallback
    : parsed;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const config = { ...DEFAULT_CONFIG };
  // Force the types: config may arrive as strings from a form.
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    config[key] = numberOr(raw[key], DEFAULT_CONFIG[key]);
  }
  return config;
}
