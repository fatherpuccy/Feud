// Add boosts of one type to a player's wallet after a payment was verified.
//
// This is the ONLY path that increases a boost balance. It must never be
// reachable from a client-facing endpoint without a Stripe-verified purchase
// row behind it.
function "payment/boost_credit" {
  input {
    int feud_id
    int feud_player_id
    text boost_key filters=trim|min:1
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

    function.run "payment/boost_get_wallet" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.feud_player_id
        boost_key     : $input.boost_key
      }
    } as $wallet

    var $new_balance {
      value = ($wallet.balance|first_notnull:0) + $input.quantity
    }

    db.edit feud_boost_wallet {
      field_name = "id"
      field_value = $wallet.id
      data = {
        balance   : $new_balance
        updated_at: "now"|to_timestamp
      }
    } as $updated

    // Append-only audit trail, so any disputed balance can be reconstructed.
    db.add feud_boost_ledger {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.feud_player_id
        boost_key     : $input.boost_key
        delta         : $input.quantity
        reason        : $input.reason|first_notnull:"purchase"
        purchase_id   : $input.purchase_id
        balance_after : $new_balance
        note          : $input.note
      }
    } as $_ledger
  }

  response = {
    feud_player_id: $input.feud_player_id
    boost_key     : $input.boost_key
    balance       : $new_balance
  }
  guid = "Z-gAVXSQxpaxIhQDfXTdA7RgGn0"
}
