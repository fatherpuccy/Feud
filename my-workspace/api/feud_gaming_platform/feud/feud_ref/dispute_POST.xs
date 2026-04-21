// Open a dispute for a feud
query "feud/{feud_ref}/dispute" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to dispute
    text feud_ref filters=trim|min:1
  
    // Reason for the dispute
    text reason filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/open_dispute" {
      input = {
        feud_id              : $feud.id
        winner_feud_player_id: $auth.id
        reason               : $input.reason
      }
    } as $dispute
  }

  response = $dispute
  guid = "mePGOd_ipntgwMVCzOgnI6DDDo4"
}