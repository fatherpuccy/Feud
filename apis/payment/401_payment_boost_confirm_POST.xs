// Settle a Boost purchase when the browser comes back from Stripe Checkout.
//
// The webhook is the reliable path; this is the fast one, so the player sees
// their boosts the instant they land back on the feud page instead of waiting
// on webhook delivery. Both funnel into the same verified, idempotent settle.
query "payment/boost/confirm" verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1
    text session_id filters=trim|min:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_confirm:" ~ ($input.player_id|to_text)
        max_requests  : 20
        window_seconds: 300
      }
    } as $_rl

    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }

    db.query feud_boost_purchase {
      where = $db.feud_boost_purchase.provider_session_id == $input.session_id
      return = {type: "single"}
    } as $purchase

    // This session may instead be a Combo purchase (see
    // feud_boost_combo_purchase / tables/46_boost_combo.xs), which has no row
    // in feud_boost_purchase. Look there before deciding the session is
    // unknown.
    var $combo_purchase {
      value = null
    }

    conditional {
      if ($purchase == null) {
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.provider_session_id == $input.session_id
          return = {type: "single"}
        } as $combo_purchase
      }
    }

    // Or an Unlimited Boost Pass (see feud_boost_unlimited_purchase /
    // tables/48_boost_unlimited_pass.xs), the third and last shape a boost
    // session can have. Checked only once the other two have come up empty.
    var $pass_purchase {
      value = null
    }

    conditional {
      if ($purchase == null && $combo_purchase == null) {
        db.query feud_boost_unlimited_purchase {
          where = $db.feud_boost_unlimited_purchase.provider_session_id == $input.session_id
          return = {type: "single"}
        } as $pass_purchase
      }
    }

    precondition ($purchase != null || $combo_purchase != null || $pass_purchase != null) {
      error_type = "notfound"
      error = "Unknown checkout session"
    }

    // A session may only be confirmed by the player who started it.
    conditional {
      if ($purchase != null) {
        precondition ($purchase.feud_player_id == $input.player_id && $purchase.feud_id == $input.feud_id) {
          error_type = "accessdenied"
          error = "This checkout session belongs to another player"
        }
      }

      elseif ($combo_purchase != null) {
        precondition ($combo_purchase.feud_player_id == $input.player_id && $combo_purchase.feud_id == $input.feud_id) {
          error_type = "accessdenied"
          error = "This checkout session belongs to another player"
        }
      }

      else {
        precondition ($pass_purchase.feud_player_id == $input.player_id && $pass_purchase.feud_id == $input.feud_id) {
          error_type = "accessdenied"
          error = "This checkout session belongs to another player"
        }
      }
    }

    function.run "payment/boost_settle_session" {
      input = {session_id: $input.session_id}
    } as $settlement

    // Re-read after settling so the response carries the post-credit balance.
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $settled_player

    // quantity is only meaningful for a single-boost purchase; a combo row
    // reports quantity_per_boost, since it credits N of every enabled boost
    // instead of one quantity of one boost_key. A pass purchase credits no
    // quantity at all, so it reports null and is described by its window
    // instead — the client switches on `kind` rather than guessing from
    // which fields came back populated.
    var $response_quantity {
      value = null
    }

    var $response_kind {
      value = "boost"
    }

    conditional {
      if ($purchase != null) {
        var.update $response_quantity {
          value = $purchase.quantity
        }
      }

      elseif ($combo_purchase != null) {
        var.update $response_quantity {
          value = $combo_purchase.quantity_per_boost
        }

        var.update $response_kind {
          value = "combo"
        }
      }

      else {
        var.update $response_kind {
          value = "unlimited"
        }
      }
    }

    // Re-read through the same function the panel and the activate endpoint
    // use, so a freshly settled pass is reported by exactly the check that
    // will gate it from here on.
    function.run "payment/boost_pass_status" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
      }
    } as $pass_status
  }

  response = {
    settled                     : $settlement.settled
    kind                        : $response_kind
    quantity                    : $response_quantity
    balance                     : $settled_player.boosts_available|first_notnull:0
    unlimited_active            : $pass_status.active
    unlimited_expires_at        : $pass_status.expires_at
    unlimited_seconds_remaining : $pass_status.seconds_remaining
  }
  guid = "cci8FUmnkVk1HLabZM_qOQ45R3A"
}
