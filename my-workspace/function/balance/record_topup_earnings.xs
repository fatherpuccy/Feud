//  Pay-at-top-up earnings (user's rule, 2026-12-16): when a player tops up
//  their usage, the host of the feud they topped up in earns 60% of the
//  payment's net (after Stripe's fee), and a host referrer 5% if this is the
//  referred host's first revenue feud. Both are held 7 days from payment,
//  like every other boost sale. Boost uses no longer earn anyone anything.
//
//  Called right after a top-up is credited (balance/settle_topup) and by the
//  hourly earnings job for any top-up still without earnings. Safe to call
//  twice: it checks for an existing host row, and a unique index on
//  boost_earning (purchase_kind, purchase_id, role) rejects a duplicate.
//
//  Only top-ups whose Checkout Session matches the payout key's mode, paid on
//  or after PAYOUTS_START_AT, earn. Disputed top-ups wait; refunded never earn.
function "balance/record_topup_earnings" {
  input {
    int topup_id
  }

  stack {
    var $key {
      value = ($env.PAYOUT_PROVIDER_API_KEY|first_notnull:"")|trim
    }

    conditional {
      if ($key == "") {
        return {
          value = {status: "skipped", reason: "no_payout_key"}
        }
      }
    }

    var $session_prefix {
      value = "cs_live_"
    }

    conditional {
      if ($key|starts_with:"sk_test_") {
        var.update $session_prefix {
          value = "cs_test_"
        }
      }
    }

    var $start_ms {
      value = (($env.PAYOUTS_START_AT|first_notnull:"0")|to_text|trim|first_notempty:"0")|to_int
    }

    conditional {
      if ($session_prefix == "cs_live_" && $start_ms <= 0) {
        return {
          value = {status: "skipped", reason: "no_start_date"}
        }
      }
    }

    db.get boost_balance_topup {
      field_name = "id"
      field_value = $input.topup_id
    } as $topup

    conditional {
      if ($topup == null) {
        return {
          value = {status: "skipped", reason: "not_found"}
        }
      }
    }

    conditional {
      if ($topup.status != "paid") {
        return {
          value = {status: "skipped", reason: $topup.status}
        }
      }
    }

    var $session_id {
      value = ($topup.provider_session_id|first_notnull:"")|to_text
    }

    var $session_matches {
      value = $session_id|starts_with:$session_prefix
    }

    conditional {
      if ($session_matches == false) {
        return {
          value = {status: "skipped", reason: "other_mode"}
        }
      }
    }

    var $paid_ms {
      value = $topup.paid_at|first_notnull:0
    }

    conditional {
      if ($paid_ms < $start_ms) {
        return {
          value = {status: "skipped", reason: "before_start"}
        }
      }
    }

    var $feud_id {
      value = $topup.feud_id|first_notnull:0
    }

    conditional {
      if ($feud_id <= 0) {
        return {
          value = {status: "skipped", reason: "no_feud"}
        }
      }
    }

    db.query boost_earning {
      where = $db.boost_earning.purchase_kind == "topup" && $db.boost_earning.purchase_id == $topup.id && $db.boost_earning.role == "host"
      return = {type: "count"}
    } as $already

    conditional {
      if ($already > 0) {
        return {
          value = {status: "already_recorded"}
        }
      }
    }

    db.get feud {
      field_name = "id"
      field_value = $feud_id
    } as $feud

    conditional {
      if ($feud == null) {
        return {
          value = {status: "skipped", reason: "feud_not_found"}
        }
      }
    }

    var $net_total {
      value = $topup.net_cents|first_notnull:0
    }

    var $gross_total {
      value = $topup.gross_cents|first_notnull:0
    }

    var $fee_total {
      value = $topup.fee_cents|first_notnull:0
    }

    var $settle_currency {
      value = ($topup.settle_currency|first_notnull:"")|to_text
    }

    var $charge_id {
      value = ($topup.charge_id|first_notnull:"")|to_text
    }

    // Settled figures come from Stripe's balance transaction, in the Stripe
    // account's settlement currency (CAD). Fetched once, then kept.
    conditional {
      if ($net_total <= 0) {
        var $intent_id {
          value = ($topup.provider_payment_intent_id|first_notnull:"")|to_text
        }

        precondition ($intent_id != "") {
          error_type = "inputerror"
          error = "Top-up has no payment intent"
        }

        function.run "payout/stripe_request" {
          input = {
            path: "/v1/payment_intents/" ~ $intent_id ~ "?expand[]=latest_charge.balance_transaction"
          }
        } as $intent

        var $charge {
          value = $intent.latest_charge
        }

        precondition ($charge != null) {
          error_type = "inputerror"
          error = "Stripe returned no charge for this top-up"
        }

        var $bt {
          value = $charge.balance_transaction
        }

        precondition ($bt != null) {
          error_type = "inputerror"
          error = "Top-up charge not settled yet"
        }

        var.update $net_total {
          value = $bt.net
        }

        var.update $gross_total {
          value = $bt.amount
        }

        var.update $fee_total {
          value = $bt.fee
        }

        var.update $settle_currency {
          value = ($bt.currency|first_notnull:"")|to_text|to_lower
        }

        var.update $charge_id {
          value = ($charge.id|first_notnull:"")|to_text
        }

        db.edit boost_balance_topup {
          field_name = "id"
          field_value = $topup.id
          data = {
            gross_cents    : $bt.amount
            fee_cents      : $bt.fee
            net_cents      : $bt.net
            settle_currency: $settle_currency
            charge_id      : $charge_id
          }
        } as $_settled_figures
      }
    }

    precondition ($net_total > 0) {
      error_type = "inputerror"
      error = "Top-up has no net amount"
    }

    var $available_at {
      value = $topup.paid_at|add_secs_to_timestamp:604800
    }

    var $host_share {
      value = ($net_total * 60 / 100)|floor
    }

    db.add boost_earning {
      data = {
        purchase_kind    : "topup"
        purchase_id      : $topup.id
        feud_id          : $feud.id
        recipient_user_id: $feud.user_id
        role             : "host"
        charge_id        : $charge_id
        gross_cents      : $gross_total
        fee_cents        : $fee_total
        net_cents        : $net_total
        currency         : $settle_currency
        amount_cents     : $host_share
        available_at     : $available_at
        status           : "held"
      }
    } as $_host_row

    var $referrer_share {
      value = 0
    }

    db.get user {
      field_name = "id"
      field_value = $feud.user_id
      output = ["id", "referred_by_user_id"]
    } as $host

    var $host_referrer_id {
      value = 0
    }

    conditional {
      if ($host != null) {
        var.update $host_referrer_id {
          value = $host.referred_by_user_id|first_notnull:0
        }
      }
    }

    // The referrer's 5% comes out of Feud's 40%, never the host's 60%.
    conditional {
      if ($host_referrer_id > 0) {
        function.run "referral/first_revenue_feud" {
          input = {user_id: $feud.user_id}
        } as $first_feud_id

        conditional {
          if ($first_feud_id == $feud.id) {
            var.update $referrer_share {
              value = ($net_total * 5 / 100)|floor
            }

            db.add boost_earning {
              data = {
                purchase_kind    : "topup"
                purchase_id      : $topup.id
                feud_id          : $feud.id
                recipient_user_id: $host_referrer_id
                role             : "referrer"
                charge_id        : $charge_id
                gross_cents      : $gross_total
                fee_cents        : $fee_total
                net_cents        : $net_total
                currency         : $settle_currency
                amount_cents     : $referrer_share
                available_at     : $available_at
                status           : "held"
              }
            } as $_referrer_row
          }
        }
      }
    }
  }

  response = {
    status        : "recorded"
    feud_id       : $feud.id
    host_cents    : $host_share
    referrer_cents: $referrer_share
    currency      : $settle_currency
  }
  guid = "w0GcyCTi8BLbMg2SXb6Yy-rs2kA"
}
