// Open a dispute for a feud pending confirmation
function "feud/open_dispute" {
  input {
    // Feud id to dispute
    int feud_id
  
    // Winner player id opening the dispute
    int winner_feud_player_id
  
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
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    // Simplified status model: disputes only allowed after feud is completed
    precondition ($feud.status == "completed") {
      error_type = "inputerror"
      error = "Feud is not completed"
    }
  
    precondition ($feud.winner_feud_player_id == $input.winner_feud_player_id) {
      error_type = "accessdenied"
      error = "Only the winner can open a dispute"
    }
  
    db.query feud_dispute {
      where = $db.feud_dispute.feud_id == $input.feud_id
      return = {type: "list"}
    } as $disputes
  
    precondition (($disputes|count) == 0) {
      error_type = "inputerror"
      error = "Dispute already exists"
    }
  
    db.add feud_dispute {
      data = {
        feud_id              : $input.feud_id
        winner_feud_player_id: $input.winner_feud_player_id
        description          : $input.description
        dispute_nature       : $input.dispute_nature
        item_picture         : $input.item_picture
        status               : "open"
      }
    } as $dispute
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "disputed"}
    } as $feud
  }

  response = $dispute
}
