// List games in the game library
query game_library verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Optional status filter (defaults to active)
    enum status?=active {
      values = ["active", "inactive"]
    }
  
    // Page number
    int page?=1 filters=min:1
  
    // Items per page
    int per_page?=25 filters=min:1|max:100
  
    // Adds feuds_count + the Boost catalogue to each game. Off by default so the
    // player-facing callers don't pay for three extra queries per game — only
    // the feud creation picker opts in.
    bool include_stats?
  }

  stack {
    db.query game_library {
      where = $db.game_library.status ==? $input.status
      // Best rated first; among equal averages the more-rated game leads, and
      // unrated games (average 0) fall to the end in title order.
      sort = {
        game_library.rating_avg  : "desc"
        game_library.rating_count: "desc"
        game_library.title       : "asc"
      }
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $games
  
    conditional {
      if ($input.include_stats) {
        var $enriched {
          value = []
        }
      
        foreach ($games.items) {
          each as $g {
            db.query feud {
              where = $db.feud.game_id == $g.id
              return = {type: "count"}
            } as $feuds_count_raw
          
            // Same catalogue filter the buy panel uses (enabled only, sort_order),
            // so a host previews exactly what players will be offered.
            db.query boost_type {
              where = $db.boost_type.game_id == $g.id && $db.boost_type.enabled == true
              sort = {boost_type.sort_order: "asc"}
              return = {type: "list"}
            } as $boost_rows
          
            var $boosts {
              value = []
            }
          
            foreach ($boost_rows) {
              each as $b {
                array.push $boosts {
                  value = {
                    boost_key         : $b.boost_key
                    name              : $b.name
                    description       : $b.description
                    bundle_size       : $b.bundle_size
                    bundle_price_cents: $b.bundle_price_cents
                    currency          : $b.currency
                  }
                }
              }
            }
          
            db.query boost_combo {
              where = $db.boost_combo.game_id == $g.id && $db.boost_combo.enabled == true
              return = {type: "single"}
            } as $combo_row
          
            var $combo {
              value = null
            }
          
            conditional {
              if ($combo_row != null) {
                var.update $combo {
                  value = {
                    name              : $combo_row.name
                    bundle_size       : $combo_row.bundle_size
                    bundle_price_cents: $combo_row.bundle_price_cents
                    currency          : $combo_row.currency
                  }
                }
              }
            }
          
            array.push $enriched {
              value = $g
                |set:"feuds_count":($feuds_count_raw|first_notnull:0)
                |set:"boosts":$boosts
                |set:"boost_combo":$combo
            }
          }
        }
      
        var.update $games {
          value = $games|set:"items":$enriched
        }
      }
    }
  }

  response = $games
  guid = "qp4Zw0SX70S6HQjVG0-zHnU6PqQ"
}