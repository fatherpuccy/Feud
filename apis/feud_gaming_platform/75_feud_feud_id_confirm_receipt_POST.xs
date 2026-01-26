// Confirm receipt of the item (winner only)
query "feud/{feud_id}/confirm_receipt" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to confirm
    int feud_id? filters=min:1
  }

  stack {
    function.run "feud/confirm_receipt" {
      input = {feud_id: $input.feud_id, winner_feud_player_id: $auth.id}
    } as $feud
  }

  response = $feud
}