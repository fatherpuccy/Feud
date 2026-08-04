// Add boosts to a player's balance after a payment has been verified.
//
// This is the ONLY path that increases feud_player.boosts_available. It must
// never be reachable from a client-facing endpoint without a Stripe-verified
// purchase row behind it.
function "payment/boost_credit" {
  input {
    int feud_id
    int feud_player_id
    int quantity filters=min:1
    int purchase_id?
    text reason?="purchase"
    text note?
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.feud_player_id
    } as $player

    precondition ($player != null && $player.feud_id == $input.feud_id) {
      error_type = "notfound"
      error = "Player not found for this feud"
    }

    var $new_balance {
      value = ($player.boosts_available|first_notnull:0) + $input.quantity
    }

    db.edit feud_player {
      field_name = "id"
      field_value = $input.feud_player_id
      data = {
        boosts_available: $new_balance
      }
    } as $updated

    // Append-only audit trail, so any disputed balance can be reconstructed.
    db.add feud_boost_ledger {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.feud_player_id
        delta         : $input.quantity
        reason        : $input.reason|first_notnull:"purchase"
        purchase_id   : $input.purchase_id
        balance_after : $new_balance
        note          : $input.note
      }
    } as $_ledger
  }

  response = {
    feud_player_id  : $input.feud_player_id
    boosts_available: $new_balance
  }
  guid = "Z-gAVXSQxpaxIhQDfXTdA7RgGn0"
}
