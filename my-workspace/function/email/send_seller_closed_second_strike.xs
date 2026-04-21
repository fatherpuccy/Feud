// Placeholder: seller closed (second strike)
function "email/send_seller_closed_second_strike" {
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
  guid = "pTlYYHyF9n3kiLM0vMiRM9TRYfM"
}