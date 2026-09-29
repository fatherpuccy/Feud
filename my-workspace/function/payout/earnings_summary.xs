// Recorded earnings for one recipient on one feud, split into what's still
// coming (held or payable) and what's already been transferred. Cancelled
// (reversed) and clawed-back rows count as nothing.
function "payout/earnings_summary" {
  input {
    int feud_id
    int recipient_user_id
    text role filters=trim
  }

  stack {
    db.query boost_earning {
      where = $db.boost_earning.feud_id == $input.feud_id && $db.boost_earning.recipient_user_id == $input.recipient_user_id && $db.boost_earning.role == $input.role
      return = {type: "list"}
    } as $rows

    var $incoming_cents {
      value = 0
    }

    var $paid_cents {
      value = 0
    }

    var $currency {
      value = "cad"
    }

    foreach ($rows) {
      each as $e {
        var.update $currency {
          value = $e.currency
        }

        conditional {
          if ($e.status == "held" || $e.status == "available") {
            var.update $incoming_cents {
              value = $incoming_cents + $e.amount_cents
            }
          }

          elseif ($e.status == "paid") {
            var.update $paid_cents {
              value = $paid_cents + $e.amount_cents
            }
          }
        }
      }
    }
  }

  response = {
    incoming_cents: $incoming_cents
    paid_cents    : $paid_cents
    total_cents   : $incoming_cents + $paid_cents
    currency      : $currency
  }
  guid = "hNqFonfcIv3RSKPmgH9zjKRjv0s"
}
