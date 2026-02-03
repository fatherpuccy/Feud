// Summarize visits per feud for a seller
function "feud/visit_summary" {
  input {
    int user_id?
    int seller_user_id?
  }

  stack {
    // Determine seller ID from input or auth
    var $seller_id {
      value = null
    }
  
    // Try user_id first
    conditional {
      if ($input.user_id != null && $input.user_id > 0) {
        var.update $seller_id {
          value = $input.user_id
        }
      }
    }
  
    // Try seller_user_id second
    conditional {
      if ($seller_id == null && $input.seller_user_id != null && $input.seller_user_id > 0) {
        var.update $seller_id {
          value = $input.seller_user_id
        }
      }
    }
  
    // Fall back to authenticated user
    conditional {
      if ($seller_id == null && $auth.id != null) {
        var.update $seller_id {
          value = $auth.id
        }
      }
    }
  
    precondition ($seller_id != null) {
      error_type = "inputerror"
      error = "Seller id required"
    }
  
    db.query feud {
      where = $db.feud.user_id == $seller_id
      return = {type: "list"}
    } as $feuds
  
    var $summary {
      value = []
    }
  
    foreach ($feuds) {
      each as $feud {
        db.query feud_visit {
          where = $db.feud_visit.feud_id == $feud.id
          return = {type: "count"}
        } as $visit_count
      
        array.push $summary {
          value = {
            feud_id: $feud.id
            visits : $visit_count
            title  : $feud.title
          }
        }
      }
    }
  }

  response = $summary
}