// Resolve a feud dispute by releasing payout to the seller
function "feud/resolve_dispute_release" {
  input {
    // Feud id to release
    int feud_id
  
    // Optional resolution notes
    text resolution_notes? filters=trim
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
  
    precondition ($feud.status == "disputed") {
      error_type = "inputerror"
      error = "Feud is not disputed"
    }
  
    db.query feud_dispute {
      where = $db.feud_dispute.feud_id == $input.feud_id
      return = {type: "list"}
    } as $disputes
  
    var $dispute {
      value = $disputes|first
    }
  
    precondition ($dispute != null) {
      error_type = "inputerror"
      error = "Dispute not found"
    }
  
    // Idempotency: block if dispute is already resolved
    precondition ($dispute.status == "open" || $dispute.status == "under_review") {
      error_type = "inputerror"
      error = "Dispute has already been resolved"
    }
  
    db.transaction {
      stack {
        function.run "payment/release_feud_payout" {
          input = {feud_id: $feud.id}
        } as $payout
      
        db.edit feud_dispute {
          field_name = "id"
          field_value = $dispute.id
          data = {
            status          : "resolved_release"
            resolution_notes: $input.resolution_notes
          }
        } as $dispute
      
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {status: "completed"}
        } as $feud
      }
    }
  }

  response = {feud: $feud, dispute: $dispute, payout: $payout}
  guid = "M5PbI2Ufe5nfjuDl4pm1BHnskDE"
}