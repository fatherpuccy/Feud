// Turn one paid boost sale into earnings rows: the host's 60% of net, plus the
// referrer's 5% of net when the sale is on the referred host's first revenue
// feud. Feud keeps the rest: 40%, or 35% when a referrer is paid (the 5% comes
// out of Feud's share, so the host always keeps 60%).
// Net and currency come from Stripe's balance transaction for the charge.
// Safe to call twice: it returns early if the host row already exists.
function "payout/record_sale_earnings" {
  input {
    text purchase_kind filters=trim
    int purchase_id
    int feud_id
    text payment_intent_id filters=trim|min:1
    timestamp paid_at
  }

  stack {
    db.query boost_earning {
      where = $db.boost_earning.purchase_kind == $input.purchase_kind && $db.boost_earning.purchase_id == $input.purchase_id && $db.boost_earning.role == "host"
      return = {type: "single"}
    } as $existing
  
    conditional {
      if ($existing != null) {
        return {
          value = {created: 0, reason: "already recorded"}
        }
      }
    }
  
    function.run "payout/stripe_request" {
      input = {
        path: "/v1/payment_intents/" ~ $input.payment_intent_id ~ "?expand[]=latest_charge.balance_transaction"
      }
    } as $intent
  
    var $charge {
      value = $intent.latest_charge
    }
  
    precondition ($charge != null) {
      error_type = "inputerror"
      error = "Stripe returned no charge for this payment."
    }
  
    precondition ($charge.balance_transaction != null) {
      error_type = "inputerror"
      error = "Stripe returned no settled charge for this payment."
    }
  
    // A sale refunded before we ever recorded it earns nothing
    conditional {
      if (($charge.amount_refunded|first_notnull:0) > 0) {
        return {
          value = {created: 0, reason: "refunded"}
        }
      }
    }
  
    var $bt {
      value = $charge.balance_transaction
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    var $available_at {
      value = $input.paid_at|add_secs_to_timestamp:604800
    }
  
    var $host_share {
      value = ($bt.net * 60 / 100)|floor
    }
  
    db.add boost_earning {
      data = {
        purchase_kind    : $input.purchase_kind
        purchase_id      : $input.purchase_id
        feud_id          : $feud.id
        recipient_user_id: $feud.user_id
        role             : "host"
        charge_id        : $charge.id
        gross_cents      : $bt.amount
        fee_cents        : $bt.fee
        net_cents        : $bt.net
        currency         : $bt.currency
        amount_cents     : $host_share
        available_at     : $available_at
        status           : "held"
      }
    } as $host_row
  
    var $created {
      value = 1
    }
  
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
      output = ["id", "referred_by_user_id"]
    } as $host
  
    conditional {
      // Unset ids come back as 0, not null, so test for a real id
      if (($host.referred_by_user_id|first_notnull:0) > 0) {
        function.run "referral/first_revenue_feud" {
          input = {user_id: $host.id}
        } as $first_feud_id
      
        conditional {
          if ($first_feud_id == $feud.id) {
            var $referrer_share {
              value = ($bt.net * 5 / 100)|floor
            }
          
            db.add boost_earning {
              data = {
                purchase_kind    : $input.purchase_kind
                purchase_id      : $input.purchase_id
                feud_id          : $feud.id
                recipient_user_id: $host.referred_by_user_id
                role             : "referrer"
                charge_id        : $charge.id
                gross_cents      : $bt.amount
                fee_cents        : $bt.fee
                net_cents        : $bt.net
                currency         : $bt.currency
                amount_cents     : $referrer_share
                available_at     : $available_at
                status           : "held"
              }
            } as $referrer_row
          
            var.update $created {
              value = 2
            }
          }
        }
      }
    }
  }

  response = {created: $created}
  guid = "q3CZmVvHCSu0aVQhxXn_5EWOzTw"
}