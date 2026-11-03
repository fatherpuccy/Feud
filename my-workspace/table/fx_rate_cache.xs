// Today's exchange rates from 1 USD, cached so the feud page can show boost
// prices in a visitor's own currency without every visitor calling the rate
// feed. Display only: checkout always charges the real USD price. Refreshed
// by fx/usd_rates at most every 12 hours; the newest row is the one used.
table fx_rate_cache {
  auth = false

  schema {
    int id
    timestamp created_at?=now

    // Units of each currency per 1 USD, keyed by lowercase ISO code
    // ({"qar": 3.64, "eur": 0.89, ...}).
    json rates

    // The feed's own date for these rates, e.g. "2026-11-03".
    text rates_date?

    timestamp fetched_at
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "fetched_at", op: "desc"}]}
  ]
  guid = "MulQ39Uwyuz0q0hcr5y_jWpIAiY"
}
