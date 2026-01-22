// Summarize visits per feud for a seller
function "feud/visit_summary" {
  input {
    int user_id?
    int seller_user_id?
  }

  stack {
    var $seller_id {
      value = $input.user_id
    }
  
    conditional {
      if ($seller_id == null) {
        var.update $seller_id {
          value = $input.seller_user_id
        }
      }
    }
  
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