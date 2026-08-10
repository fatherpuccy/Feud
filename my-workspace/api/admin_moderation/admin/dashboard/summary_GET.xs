// Platform-wide KPI rollup for the admin dashboard overview
query "admin/dashboard/summary" verb=GET {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
  }

  stack {
    db.query feud {
      // No real filter — this endpoint aggregates across every feud
      where = $db.feud.id > 0
      return = {type: "list"}
    } as $feuds

    var $active_feuds_count {
      value = 0
    }

    var $completed_feuds_count {
      value = 0
    }

    var $cancelled_feuds_count {
      value = 0
    }

    var $total_players {
      value = 0
    }

    var $total_visitors {
      value = 0
    }

    var $total_entry_revenue {
      value = 0
    }

    var $total_boost_revenue {
      value = 0
    }

    var $top_feud_by_revenue {
      value = null
    }

    var $top_revenue_amount {
      value = null
    }

    var $top_feud_by_visitors {
      value = null
    }

    var $top_visitors_amount {
      value = null
    }

    foreach ($feuds) {
      each as $f {
        conditional {
          if ($f.status == "active") {
            var.update $active_feuds_count {
              value = $active_feuds_count + 1
            }
          }
        }

        conditional {
          if ($f.status == "completed") {
            var.update $completed_feuds_count {
              value = $completed_feuds_count + 1
            }
          }
        }

        conditional {
          if ($f.status == "cancelled") {
            var.update $cancelled_feuds_count {
              value = $cancelled_feuds_count + 1
            }
          }
        }

        var $players_count {
          value = $f.players_count|first_notnull:0
        }

        var $impressions_count {
          value = $f.impressions_count|first_notnull:0
        }

        var $revenue_amount {
          value = $f.revenue_amount|first_notnull:0
        }

        var.update $total_players {
          value = $total_players + $players_count
        }

        var.update $total_visitors {
          value = $total_visitors + $impressions_count
        }

        var.update $total_entry_revenue {
          value = $total_entry_revenue + $revenue_amount
        }

        // Only "paid" boost purchases count as real revenue
        db.query feud_boost_purchase {
          where = $db.feud_boost_purchase.feud_id == $f.id && $db.feud_boost_purchase.status == "paid"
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

        var $feud_boost_revenue {
          value = ($boost_cents / 100)|round:2
        }

        var.update $total_boost_revenue {
          value = $total_boost_revenue + $feud_boost_revenue
        }

        var $feud_total_revenue {
          value = $revenue_amount + $feud_boost_revenue
        }

        conditional {
          if ($top_revenue_amount == null || $feud_total_revenue > $top_revenue_amount) {
            var.update $top_revenue_amount {
              value = $feud_total_revenue
            }

            var.update $top_feud_by_revenue {
              value = {feud_id: $f.id, title: $f.title, revenue: $feud_total_revenue}
            }
          }
        }

        conditional {
          if ($top_visitors_amount == null || $impressions_count > $top_visitors_amount) {
            var.update $top_visitors_amount {
              value = $impressions_count
            }

            var.update $top_feud_by_visitors {
              value = {feud_id: $f.id, title: $f.title, visitors: $impressions_count}
            }
          }
        }
      }
    }

    var $total_feuds_count {
      value = $feuds|count
    }

    var $conversion_rate_percent {
      value = 0
    }

    conditional {
      if ($total_visitors > 0) {
        var.update $conversion_rate_percent {
          value = (($total_players / $total_visitors) * 100)|round:2
        }
      }
    }

    var $total_revenue {
      value = $total_entry_revenue + $total_boost_revenue
    }

    // Realized platform cut — only populated once feuds settle/payout, so this
    // will read 0 while most feuds are still active. Kept separate from total_revenue.
    db.query platform_revenue {
      where = $db.platform_revenue.id > 0
      return = {type: "list"}
    } as $platform_rows

    var $total_platform_earnings_settled {
      value = 0
    }

    foreach ($platform_rows) {
      each as $p {
        var.update $total_platform_earnings_settled {
          value = $total_platform_earnings_settled + ($p.amount|first_notnull:0)
        }
      }
    }

    var $data {
      value = {
        active_feuds_count             : $active_feuds_count
        completed_feuds_count          : $completed_feuds_count
        cancelled_feuds_count          : $cancelled_feuds_count
        total_feuds_count              : $total_feuds_count
        total_players                  : $total_players
        total_visitors                 : $total_visitors
        conversion_rate_percent        : $conversion_rate_percent
        total_entry_revenue            : $total_entry_revenue
        total_boost_revenue            : $total_boost_revenue
        total_revenue                  : $total_revenue
        total_platform_earnings_settled: $total_platform_earnings_settled
        top_feud_by_revenue            : $top_feud_by_revenue
        top_feud_by_visitors           : $top_feud_by_visitors
      }
    }

    var $out {
      value = {success: true, data: $data, error: null}
    }
  }

  response = $out
  tags = ["admin", "dashboard"]
  guid = "K3n2v9pQ7dLxRz8mYb1TfWcAsE0h"
}
