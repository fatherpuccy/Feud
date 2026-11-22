// Called by the feud page when the player comes back from a top-up Checkout
// (?topup_session=...). Settles it if the webhook hasn't yet, then returns
// the player's balance. Safe to call repeatedly.
query "payment/boost/topup/confirm" verb=POST {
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
        key           : "boost_topup_confirm:" ~ ($input.player_id|to_text)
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

    db.query boost_balance_topup {
      where = $db.boost_balance_topup.provider_session_id == $input.session_id
      return = {type: "single"}
    } as $topup

    precondition ($topup != null) {
      error_type = "notfound"
      error = "Unknown checkout session"
    }

    // The player who paid, or another player linked to the same balance.
    function.run "balance/player_account" {
      input = {feud_player_id: $player.id}
    } as $mine

    var $owns {
      value = false
    }

    conditional {
      if ($topup.feud_player_id == $player.id) {
        var.update $owns {
          value = true
        }
      }

      elseif ($mine.status == "linked" && $mine.account_id == $topup.account_id) {
        var.update $owns {
          value = true
        }
      }
    }

    precondition ($owns) {
      error_type = "accessdenied"
      error = "This checkout session belongs to another player"
    }

    function.run "balance/settle_topup" {
      input = {session_id: $input.session_id}
    } as $settlement

    function.run "balance/player_account" {
      input = {feud_player_id: $player.id}
    } as $balance
  }

  response = {
    settled        : $settlement.settled ?? false
    already_settled: $settlement.already_settled ?? false
    reason         : $settlement.reason ?? ""
    amount_cents   : $topup.amount_cents
    balance        : $balance
  }
  guid = "I3tpOW74gImX9G1Mb9McOZEASYI"
}
