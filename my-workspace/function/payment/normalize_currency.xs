// Normalize and validate supported currencies
function "payment/normalize_currency" {
  input {
    text currency? filters=trim
  }

  stack {
    var $currency_raw {
      value = $input.currency|first_notnull:"usd"
    }
  
    var $currency {
      value = $currency_raw|trim
    }
  
    var $is_supported {
      value = $currency == "usd" || $currency == "eur" || $currency == "gbp" || $currency == "cad" || $currency == "aud" || $currency == "jpy" || $currency == "cny"
    }
  
    precondition ($is_supported) {
      error_type = "inputerror"
      error = "Unsupported currency"
    }
  
    var $exponent {
      value = 2
    }
  
    conditional {
      if ($currency == "jpy") {
        var.update $exponent {
          value = 0
        }
      }
    }
  }

  response = {currency: $currency, exponent: $exponent}
  guid = "K5oQceY8frFg_9C3ioWlursOdOY"
}