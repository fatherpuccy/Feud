// Open a dispute for a feud
query "feud/{feud_ref}/dispute" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to dispute
    text feud_ref filters=trim|min:1
  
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

    // Optional supporting photo
    image item_picture?
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/open_dispute" {
      input = {
        feud_id              : $feud.id
        winner_feud_player_id: $auth.id
        description          : $input.description
        dispute_nature       : $input.dispute_nature
        item_picture         : $input.item_picture
      }
    } as $dispute
  }

  response = $dispute
}
