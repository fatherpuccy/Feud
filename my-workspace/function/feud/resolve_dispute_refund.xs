// Resolve a feud dispute by refunding entrants
function "feud/resolve_dispute_refund" {
  input {
    // Feud id to refund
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
        function.run "payment/refund_feud_payments" {
          input = {feud_id: $feud.id}
        } as $refund_result
      
        db.edit feud_dispute {
          field_name = "id"
          field_value = $dispute.id
          data = {
            status          : "resolved_refund"
            resolution_notes: $input.resolution_notes
          }
        } as $dispute
      
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {status: "refunded"}
        } as $feud
      }
    }
  }

  response = {feud: $feud, dispute: $dispute, refund: $refund_result}
  guid = "mz2vrt2W3QaciSlRGwnquUkzCOg"
}