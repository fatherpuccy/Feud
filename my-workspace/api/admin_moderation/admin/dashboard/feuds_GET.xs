// Per-feud breakdown for the admin dashboard (revenue, time remaining, visitors/players)
query "admin/dashboard/feuds" verb=GET {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    enum status?="all" {
      values = ["all", "active", "completed", "cancelled"]
    }

    enum sort?="newest" {
      values = ["newest", "revenue_desc", "visitors_desc", "ending_soon"]
    }

    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
    text search? filters=trim
  }

  stack {
    // "all" means no status filter — ==? treats a null right-hand side as a no-op
    var $status_for_query {
      value = ($input.status == "all") ? null : $input.status
    }

    var $rows {
      value = null
    }

    conditional {
      if ($input.sort == "visitors_desc") {
        db.query feud {
          where = $db.feud.status ==? $status_for_query
          sort = {feud.impressions_count: "desc"}
          return = {type: "list"}
        } as $rows
      }
    }

    conditional {
      if ($rows == null && $input.sort == "ending_soon") {
        db.query feud {
          where = $db.feud.status ==? $status_for_query
          sort = {feud.end_time: "asc"}
          return = {type: "list"}
        } as $rows
      }
    }

    conditional {
      if ($rows == null && $input.sort == "revenue_desc") {
        // DB-level sort here is only a best-effort pre-order — this sort mode needs
        // entry + boost revenue combined, so it gets re-sorted in-memory below anyway.
        db.query feud {
          where = $db.feud.status ==? $status_for_query
          sort = {feud.revenue_amount: "desc"}
          return = {type: "list"}
        } as $rows
      }
    }

    conditional {
      if ($rows == null) {
        db.query feud {
          where = $db.feud.status ==? $status_for_query
          sort = {feud.created_at: "desc"}
          return = {type: "list"}
        } as $rows
      }
    }

    var $search_text {
      value = ($input.search|first_notnull:"")|to_lower
    }

    var $items {
      value = []
    }

    foreach ($rows) {
      each as $f {
        var $include {
          value = true
        }

        conditional {
          if ($search_text != "") {
            var $title_matches {
              value = ($f.title|first_notnull:"")|to_lower|contains:$search_text
            }

            conditional {
              if ($title_matches == false) {
                var.update $include {
                  value = false
                }
              }
            }
          }
        }

        conditional {
          if ($include) {
            db.get game_library {
              field_name = "id"
              field_value = $f.game_id
            } as $game

            conditional {
              if ($game == null) {
                var $game {
                  value = {}
                }
              }
            }

            db.get user {
              field_name = "id"
              field_value = $f.user_id
            } as $seller

            conditional {
              if ($seller == null) {
                var $seller {
                  value = {}
                }
              }
            }

            var $players_count {
              value = $f.players_count|first_notnull:0
            }

            var $impressions_count {
              value = $f.impressions_count|first_notnull:0
            }

            var $conversion_rate_percent {
              value = 0
            }

            conditional {
              if ($impressions_count > 0) {
                var.update $conversion_rate_percent {
                  value = (($players_count / $impressions_count) * 100)|round:2
                }
              }
            }

            var $public_url {
              value = ($env.FRONTEND_BASE_URL|first_notnull:"") ~ "/feud/" ~ ($f.slug|first_notnull:"")
            }

            array.push $items {
              value = ```
                {
                  feud_id           : $f.id
                  title             : $f.title
                  slug              : $f.slug
                  public_url        : $public_url
                  game_id           : $f.game_id
                  game_title        : $game.title
                  seller_user_id    : $f.user_id
                  seller_email      : $seller.email
                  status            : $f.status
                  moderation_status : $f.moderation_status
                  start_time        : $f.start_time
                  end_time          : $f.end_time
                  entry_fee_amount  : $f.entry_fee_amount
                  entry_fee_currency: $f.entry_fee_currency
                  is_free           : $f.is_free
                  revenue_amount    : $f.revenue_amount|first_notnull:0
                  revenue_currency  : $f.revenue_currency
                  players_count     : $players_count
                  impressions_count : $impressions_count
                  conversion_rate_percent: $conversion_rate_percent
                  winners_count     : $f.winners_count
                }
                ```
            }
          }
        }
      }
    }

    var $total {
      value = $items|count
    }

    var $final_items {
      value = []
    }

    conditional {
      if ($input.sort == "revenue_desc") {
        // Sort depends on boost revenue, which isn't a plain column, so every
        // matching feud needs its boost total computed before we can rank+paginate.
        var $items_with_revenue {
          value = []
        }

        foreach ($items) {
          each as $it {
            db.query feud_boost_purchase {
              where = $db.feud_boost_purchase.feud_id == $it.feud_id && $db.feud_boost_purchase.status == "paid"
              return = {type: "list"}
            } as $boost_rows

            var $boost_cents {
              value = 0
            }

            foreach ($boost_rows) {
              each as $b {
                var.update $boost_cents {
                  value = $boost_cents + ($b.total_amount_cents|first_notnull:0)
                }
              }
            }

            var $boost_revenue_amount {
              value = ($boost_cents / 100)|round:2
            }

            var $item_total_revenue {
              value = $it.revenue_amount + $boost_revenue_amount
            }

            array.push $items_with_revenue {
              value = $it|set:"boost_revenue_amount":$boost_revenue_amount|set:"total_revenue":$item_total_revenue
            }
          }
        }

        // Manual descending selection sort by total_revenue — no array-of-objects
        // sort filter is available, and this list is small (admin panel, all feuds).
        var $remaining {
          value = $items_with_revenue
        }

        var $sorted_items {
          value = []
        }

        foreach ($items_with_revenue) {
          each as $ignore {
            var $remaining_count {
              value = $remaining|count
            }

            conditional {
              if ($remaining_count > 0) {
                var $max_item {
                  value = null
                }

                foreach ($remaining) {
                  each as $candidate {
                    conditional {
                      if ($max_item == null || $candidate.total_revenue > $max_item.total_revenue) {
                        var.update $max_item {
                          value = $candidate
                        }
                      }
                    }
                  }
                }

                array.push $sorted_items {
                  value = $max_item
                }

                var $new_remaining {
                  value = []
                }

                foreach ($remaining) {
                  each as $candidate {
                    conditional {
                      if ($candidate.feud_id != $max_item.feud_id) {
                        array.push $new_remaining {
                          value = $candidate
                        }
                      }
                    }
                  }
                }

                var.update $remaining {
                  value = $new_remaining
                }
              }
            }
          }
        }

        var $start {
          value = ($input.page - 1) * $input.per_page
        }

        var $end {
          value = $start + $input.per_page
        }

        var.update $final_items {
          value = $sorted_items|slice:$start:$end
        }
      }

      else {
        // Already in the right DB-level order — paginate first, then only compute
        // boost revenue for the feuds that actually land on this page.
        var $start {
          value = ($input.page - 1) * $input.per_page
        }

        var $end {
          value = $start + $input.per_page
        }

        var $page_items {
          value = $items|slice:$start:$end
        }

        foreach ($page_items) {
          each as $it {
            db.query feud_boost_purchase {
              where = $db.feud_boost_purchase.feud_id == $it.feud_id && $db.feud_boost_purchase.status == "paid"
              return = {type: "list"}
            } as $boost_rows

            var $boost_cents {
              value = 0
            }

            foreach ($boost_rows) {
              each as $b {
                var.update $boost_cents {
                  value = $boost_cents + ($b.total_amount_cents|first_notnull:0)
                }
              }
            }

            var $boost_revenue_amount {
              value = ($boost_cents / 100)|round:2
            }

            var $item_total_revenue {
              value = $it.revenue_amount + $boost_revenue_amount
            }

            array.push $final_items {
              value = $it|set:"boost_revenue_amount":$boost_revenue_amount|set:"total_revenue":$item_total_revenue
            }
          }
        }
      }
    }

    var $total_pages {
      value = (($total + $input.per_page - 1) / $input.per_page)|to_int
    }

    var $data {
      value = {
        items : $final_items
        paging: {
          page      : $input.page
          per_page  : $input.per_page
          total     : $total
          total_pages: $total_pages
        }
      }
    }

    var $out {
      value = {success: true, data: $data, error: null}
    }
  }

  response = $out
  tags = ["admin", "dashboard"]
  guid = "P8k1cV6yFhTn3rZmWqU9BxLdSj4o"
}
