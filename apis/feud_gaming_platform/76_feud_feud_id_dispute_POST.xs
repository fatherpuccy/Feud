// Open a dispute for a feud
query "feud/{feud_id}/dispute" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to dispute
    int feud_id? filters=min:1
  
    // Description of the dispute
    text description filters=trim|min:1

    // Nature of the dispute (optional)
    enum dispute_nature? {
      values = [
        "not_arrived_after_eta"
        "arrived_damaged"
        "arrived_different_from_pictures"
        "other"
      ]
    }
  }

  stack {
    function.run "feud/open_dispute" {
      input = {
        feud_id              : $input.feud_id
        winner_feud_player_id: $auth.id
        description          : $input.description
        dispute_nature       : $input.dispute_nature
      }
    } as $dispute
  }

  response = $dispute
}
