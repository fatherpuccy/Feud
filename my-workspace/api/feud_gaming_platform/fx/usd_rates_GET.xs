//  Exchange rates from 1 USD, for showing boost prices in a visitor's own
//  currency. Display only: checkout always charges the real USD price.
//
//  Served from fx_rate_cache and refreshed from the free daily rate feed
//  (fawazahmed0/currency-api, no key) when the cache is over 12 hours old. If
//  the feed can't be reached, the last good rates are served instead; with no
//  rates at all the page simply shows USD.
query "fx/usd_rates" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query fx_rate_cache {
      sort = {fx_rate_cache.fetched_at: "desc"}
      return = {type: "single"}
    } as $cached

    var $stale_before_ms {
      value = ("now"|to_ms) - (12 * 3600 * 1000)
    }

    var $fresh {
      value = false
    }

    conditional {
      if ($cached != null) {
        var $cached_ms {
          value = $cached.fetched_at|to_ms
        }

        conditional {
          if ($cached_ms > $stale_before_ms) {
            var.update $fresh {
              value = true
            }
          }
        }
      }
    }

    var $rates {
      value = null
    }

    var $rates_date {
      value = null
    }

    conditional {
      if ($cached != null) {
        var.update $rates {
          value = $cached.rates
        }

        var.update $rates_date {
          value = $cached.rates_date
        }
      }
    }

    conditional {
      if ($fresh == false) {
        try_catch {
          try {
            api.request {
              url = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json"
              method = "GET"
            } as $feed

            var $feed_rates {
              value = $feed.response.result.usd
            }

            conditional {
              if ($feed.response.status == 200 && $feed_rates != null) {
                var.update $rates {
                  value = $feed_rates
                }

                var.update $rates_date {
                  value = $feed.response.result.date
                }

                db.add fx_rate_cache {
                  data = {
                    rates     : $feed_rates
                    rates_date: $rates_date
                    fetched_at: "now"|to_timestamp
                  }
                } as $_saved
              }
            }
          }

          catch {
            // Feed unreachable: keep serving the last good rates.
          }
        }
      }
    }
  }

  response = {base: "usd", date: $rates_date, rates: $rates}
  guid = "Me5QuIKHYTXJK2IOqymYLBgAJZk"
}
