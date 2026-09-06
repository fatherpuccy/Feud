// KPI rollup for the admin dashboard overview. Platform-wide by default, or
// scoped to a single feud when feud_id is supplied.
query "admin/dashboard/summary" verb=GET {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    // Omit for platform-wide totals. When set, every metric below is scoped to
    // this one feud — except multi_feud_players_count, which is by definition a
    // cross-feud question (see the two-pass player walk further down).
    //
    // Deliberately no min:1 filter: an omitted optional int arrives as 0, and a
    // min filter would reject the platform-wide call before the stack runs. 0,
    // null and absent all normalise to "no filter" below instead.
    int feud_id?
  }

  stack {
    var $feud_id_raw {
      value = $input.feud_id|first_notnull:0
    }

    // `==?` treats a null right-hand side as a no-op, so one query shape serves
    // both the scoped and the platform-wide case.
    var $feud_filter {
      value = ($feud_id_raw > 0) ? $feud_id_raw : null
    }

    db.query feud {
      where = $db.feud.id ==? $feud_filter
      return = {type: "list"}
    } as $feuds

    var $scope_title {
      value = null
    }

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
          if ($f.id == $feud_filter) {
            var.update $scope_title {
              value = $f.title
            }
          }
        }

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
      where = $db.platform_revenue.feud_id ==? $feud_filter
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

    // ── Engagement + monetization rollups ────────────────────────────────────
    // Every gameplay attempt ever submitted, platform-wide.
    db.query feud_attempt {
      where = $db.feud_attempt.feud_id ==? $feud_filter
      return = {type: "count"}
    } as $attempts_count_raw

    var $total_attempts {
      value = $attempts_count_raw|first_notnull:0
    }

    // Settled purchases only — pending/expired sessions never took money.
    db.query feud_boost_purchase {
      where = $db.feud_boost_purchase.status == "paid" && $db.feud_boost_purchase.feud_id ==? $feud_filter
      return = {type: "list"}
    } as $paid_boost_rows

    db.query feud_boost_combo_purchase {
      where = $db.feud_boost_combo_purchase.status == "paid" && $db.feud_boost_combo_purchase.feud_id ==? $feud_filter
      return = {type: "list"}
    } as $paid_combo_rows

    var $total_single_boost_purchases {
      value = $paid_boost_rows|count
    }

    var $total_combo_purchases {
      value = $paid_combo_rows|count
    }

    var $total_boost_purchases {
      value = $total_single_boost_purchases + $total_combo_purchases
    }

    // Membership sets are held as pipe-delimited strings: XanoScript has no set
    // type, and a delimited `contains` check is a native string scan instead of
    // an interpreted inner loop over an ever-growing array.
    var $buyer_player_ids {
      value = "|"
    }

    var $boost_buyer_entries_count {
      value = 0
    }

    foreach ($paid_boost_rows) {
      each as $bp {
        var $bp_token {
          value = "|" ~ $bp.feud_player_id ~ "|"
        }

        conditional {
          if (($buyer_player_ids|contains:$bp_token) == false) {
            var.update $buyer_player_ids {
              value = $buyer_player_ids ~ $bp.feud_player_id ~ "|"
            }

            var.update $boost_buyer_entries_count {
              value = $boost_buyer_entries_count + 1
            }
          }
        }
      }
    }

    foreach ($paid_combo_rows) {
      each as $cp {
        var $cp_token {
          value = "|" ~ $cp.feud_player_id ~ "|"
        }

        conditional {
          if (($buyer_player_ids|contains:$cp_token) == false) {
            var.update $buyer_player_ids {
              value = $buyer_player_ids ~ $cp.feud_player_id ~ "|"
            }

            var.update $boost_buyer_entries_count {
              value = $boost_buyer_entries_count + 1
            }
          }
        }
      }
    }

    // Deliberately unscoped: the cross-feud identity graph in pass 1 has to see
    // feuds outside the filter, or "has entered more than one feud" could never
    // be true in a scoped view.
    db.query feud_player {
      where = $db.feud_player.id > 0
      return = {type: "list"}
    } as $player_rows

    // ── Pass 1 (always global): who has entered more than one feud ────────────
    var $global_seen_people {
      value = "|"
    }

    var $global_seen_person_feuds {
      value = "|"
    }

    var $multi_feud_people {
      value = "|"
    }

    foreach ($player_rows) {
      each as $gp {
        // Same person_key derivation as pass 2 — repeated rather than shared
        // because XanoScript has no inline helper to call from two loops.
        var $g_key {
          value = ($gp.email|first_notnull:"")|trim|to_lower
        }

        conditional {
          if ($g_key == "") {
            var $g_sub {
              value = ($gp.google_sub|first_notnull:"")|trim
            }

            conditional {
              if ($g_sub != "") {
                var.update $g_key {
                  value = "sub:" ~ $g_sub
                }
              }

              else {
                var.update $g_key {
                  value = "row:" ~ $gp.id
                }
              }
            }
          }
        }

        var $g_person_token {
          value = "|" ~ $g_key ~ "|"
        }

        var $g_person_feud_token {
          value = "|" ~ $g_key ~ "#" ~ $gp.feud_id ~ "|"
        }

        // Captured before the set is updated below, so it still reads "had we
        // seen this person before this row".
        var $g_is_new_person {
          value = ($global_seen_people|contains:$g_person_token) == false
        }

        conditional {
          if ($g_is_new_person) {
            var.update $global_seen_people {
              value = $global_seen_people ~ $g_key ~ "|"
            }
          }
        }

        conditional {
          if (($global_seen_person_feuds|contains:$g_person_feud_token) == false) {
            var.update $global_seen_person_feuds {
              value = $global_seen_person_feuds ~ $g_key ~ "#" ~ $gp.feud_id ~ "|"
            }

            // A new feud for someone already seen = their second (or later)
            // distinct feud. The guard keeps each person in the set once.
            conditional {
              if ($g_is_new_person == false && ($multi_feud_people|contains:$g_person_token) == false) {
                var.update $multi_feud_people {
                  value = $multi_feud_people ~ $g_key ~ "|"
                }
              }
            }
          }
        }
      }
    }

    // ── Pass 2: every reported metric, scoped to the filter ───────────────────
    // Dial-code sets, longest first. Mirrors src/constants/phoneCountryCodes.js —
    // keep the two in step when the registration selector gains a country.
    var $dial_codes_3 {
      value = "|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|241|242|243|244|245|248|249|250|251|252|254|255|256|257|258|260|261|263|264|265|267|298|299|351|352|353|354|358|359|370|371|372|380|381|385|386|420|421|423|501|502|503|504|505|506|507|591|593|595|598|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998|"
    }

    var $dial_codes_2 {
      value = "|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|"
    }

    var $dial_codes_1 {
      value = "|1|7|"
    }

    var $total_player_entries {
      value = 0
    }

    var $seen_people {
      value = "|"
    }

    var $seen_buyer_people {
      value = "|"
    }

    var $unique_players_count {
      value = 0
    }

    var $multi_feud_players_count {
      value = 0
    }

    var $boost_buyers_count {
      value = 0
    }

    var $phone_codes {
      value = []
    }

    var $phone_unknown_count {
      value = 0
    }

    foreach ($player_rows) {
      each as $p {
        var $in_scope {
          value = $feud_filter == null || $p.feud_id == $feud_filter
        }

        conditional {
          if ($in_scope) {
            // One row per feud entered, not per human — someone who enters three
            // feuds owns three of these.
            var.update $total_player_entries {
              value = $total_player_entries + 1
            }

            // feud_player rows are per-feud, so email (else the Google subject)
            // is what ties one person's entries together. Rows carrying neither
            // are counted as their own person.
            var $person_key {
              value = ($p.email|first_notnull:"")|trim|to_lower
            }

            conditional {
              if ($person_key == "") {
                var $google_key {
                  value = ($p.google_sub|first_notnull:"")|trim
                }

                conditional {
                  if ($google_key != "") {
                    var.update $person_key {
                      value = "sub:" ~ $google_key
                    }
                  }

                  else {
                    var.update $person_key {
                      value = "row:" ~ $p.id
                    }
                  }
                }
              }
            }

            var $person_token {
              value = "|" ~ $person_key ~ "|"
            }

            // Captured once and reused by the geography block below, so a person
            // with three entries contributes one player to their country rather
            // than three — keeping known+unknown equal to unique_players_count.
            var $is_new_scoped_person {
              value = ($seen_people|contains:$person_token) == false
            }

            conditional {
              if ($is_new_scoped_person) {
                var.update $seen_people {
                  value = $seen_people ~ $person_key ~ "|"
                }

                var.update $unique_players_count {
                  value = $unique_players_count + 1
                }

                // Membership comes from the global pass, so under a filter this
                // reads "players here who have also played some other feud".
                conditional {
                  if ($multi_feud_people|contains:$person_token) {
                    var.update $multi_feud_players_count {
                      value = $multi_feud_players_count + 1
                    }
                  }
                }
              }
            }

            // A buyer is a person, so one human who bought in two feuds counts once.
            var $player_token {
              value = "|" ~ $p.id ~ "|"
            }

            conditional {
              if (($buyer_player_ids|contains:$player_token) && (($seen_buyer_people|contains:$person_token) == false)) {
                var.update $seen_buyer_people {
                  value = $seen_buyer_people ~ $person_key ~ "|"
                }

                var.update $boost_buyers_count {
                  value = $boost_buyers_count + 1
                }
              }
            }

            // Registration stores phone as "+" then digits only, so the dial code
            // is recovered by longest-prefix match (3 -> 2 -> 1), never by
            // splitting on a separator. Longest-first matters: +33 must not be
            // read as +3, and a French 336… must not match a 3-digit code.
            var $phone_digits {
              value = "/[^0-9]/"|regex_replace:"":($p.phone|first_notnull:"")
            }

            var $dial_code {
              value = ""
            }

            conditional {
              if ($phone_digits != "") {
                var $pfx3 {
                  value = $phone_digits|substr:0:3
                }

                var $pfx2 {
                  value = $phone_digits|substr:0:2
                }

                var $pfx1 {
                  value = $phone_digits|substr:0:1
                }

                conditional {
                  if ($dial_codes_3|contains:("|" ~ $pfx3 ~ "|")) {
                    var.update $dial_code {
                      value = "+" ~ $pfx3
                    }
                  }
                }

                conditional {
                  if ($dial_code == "" && ($dial_codes_2|contains:("|" ~ $pfx2 ~ "|"))) {
                    var.update $dial_code {
                      value = "+" ~ $pfx2
                    }
                  }
                }

                conditional {
                  if ($dial_code == "" && ($dial_codes_1|contains:("|" ~ $pfx1 ~ "|"))) {
                    var.update $dial_code {
                      value = "+" ~ $pfx1
                    }
                  }
                }
              }
            }

            conditional {
              if ($is_new_scoped_person) {
                conditional {
                  if ($dial_code == "") {
                    var.update $phone_unknown_count {
                      value = $phone_unknown_count + 1
                    }
                  }

                  else {
                    array.push $phone_codes {
                      value = $dial_code
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    // Occurrence count per distinct code. `unique` keeps the outer loop to the
    // handful of countries actually present rather than all 148 known codes.
    var $distinct_dial_codes {
      value = $phone_codes|unique
    }

    var $geography_countries {
      value = []
    }

    foreach ($distinct_dial_codes) {
      each as $code {
        var $code_players {
          value = 0
        }

        foreach ($phone_codes) {
          each as $pc {
            conditional {
              if ($pc == $code) {
                var.update $code_players {
                  value = $code_players + 1
                }
              }
            }
          }
        }

        array.push $geography_countries {
          value = {dial_code: $code, players: $code_players}
        }
      }
    }

    var $phone_known_count {
      value = $phone_codes|count
    }

    var $geography {
      value = {
        known_players  : $phone_known_count
        unknown_players: $phone_unknown_count
        countries      : $geography_countries
      }
    }

    var $avg_attempts_per_player {
      value = 0
    }

    conditional {
      if ($total_player_entries > 0) {
        var.update $avg_attempts_per_player {
          value = ($total_attempts / $total_player_entries)|round:2
        }
      }
    }

    var $avg_attempts_per_person {
      value = 0
    }

    conditional {
      if ($unique_players_count > 0) {
        var.update $avg_attempts_per_person {
          value = ($total_attempts / $unique_players_count)|round:2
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
        total_attempts                 : $total_attempts
        total_player_entries           : $total_player_entries
        unique_players_count           : $unique_players_count
        avg_attempts_per_player        : $avg_attempts_per_player
        avg_attempts_per_person        : $avg_attempts_per_person
        multi_feud_players_count       : $multi_feud_players_count
        boost_buyers_count             : $boost_buyers_count
        boost_buyer_entries_count      : $boost_buyer_entries_count
        total_boost_purchases          : $total_boost_purchases
        total_single_boost_purchases   : $total_single_boost_purchases
        total_combo_purchases          : $total_combo_purchases
        geography                      : $geography
        scope                          : {feud_id: $feud_filter, feud_title: $scope_title}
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
