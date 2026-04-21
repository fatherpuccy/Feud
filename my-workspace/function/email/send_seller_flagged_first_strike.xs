// Placeholder: seller flagged (first strike)
function "email/send_seller_flagged_first_strike" {
  input {
    int user_id filters=min:1 {
      table = "user"
    }
  
    int feud_id filters=min:1 {
      table = "feud"
    }
  
    text reason? filters=trim
  }

  stack {
    var $out {
      value = {ok: true}
    }
  }

  response = $out
  guid = "n-e7SUHdn0FitIw7Xm_6vGQd16Y"
}