// Stripe refund / dispute events for a balance top-up
// (docs/boost_balance_spec.md 3.4). Returns {handled: false} when the charge
// isn't a top-up, so the webhook can carry on with its other handlers.
//
// charge.refunded       — the unspent part of the refunded amount comes off
//                         the paid balance; a full refund marks the top-up
//                         "refunded", and the earnings job then cancels or
//                         claws back host earnings from that top-up's uses.
// charge.dispute.created — top-up "disputed", whole balance frozen.
// charge.dispute.closed  — won: back to "paid", unfrozen when no other
//                         top-up is still disputed. Lost: the money is gone,
//                         so its unspent part comes off and the top-up is
//                         "refunded"; the balance STAYS frozen for review.
function "balance/topup_payment_event" {
  input {
    text event_type filters=trim
    text charge_id? filters=trim
    text payment_intent_id? filters=trim
    text dispute_status? filters=trim
    int amount_refunded?
    text event_id? filters=trim
  }

  stack {
    var $charge_key {
      value = ($input.charge_id|first_notnull:"")|to_text
    }

    var $intent_key {
      value = ($input.payment_intent_id|first_notnull:"")|to_text
    }

    var $event_ref {
      value = ($input.event_id|first_notnull:"")|to_text
    }

    var $topup {
      value = null
    }

    conditional {
      if ($charge_key != "") {
        db.query boost_balance_topup {
          where = $db.boost_balance_topup.charge_id == $charge_key
          return = {type: "single"}
        } as $by_charge

        var.update $topup {
          value = $by_charge
        }
      }
    }

    conditional {
      if ($topup == null && $intent_key != "") {
        db.query boost_balance_topup {
          where = $db.boost_balance_topup.provider_payment_intent_id == $intent_key
          return = {type: "single"}
        } as $by_intent

        var.update $topup {
          value = $by_intent
        }
      }
    }

    conditional {
      if ($topup == null) {
        return {
          value = {handled: false}
        }
      }
    }

    var $outcome {
      value = "ignored"
    }

    // ---- refunds ----
    conditional {
      if ($input.event_type == "charge.refunded") {
        var $refunded {
          value = $input.amount_refunded|first_notnull:0
        }

        var $remaining {
          value = $topup.remaining_cents|first_notnull:0
        }

        // Only money not yet spent can come back off the balance.
        var $debit {
          value = $refunded
        }

        conditional {
          if ($remaining < $refunded) {
            var.update $debit {
              value = $remaining
            }
          }
        }

        var $full {
          value = $refunded >= $topup.amount_cents
        }

        var $new_status {
          value = $topup.status
        }

        conditional {
          if ($full) {
            var.update $new_status {
              value = "refunded"
            }
          }
        }

        db.transaction {
          stack {
            conditional {
              if ($debit > 0) {
                function.run "balance/apply" {
                  input = {
                    account_id  : $topup.account_id
                    idem_key    : "refund:" ~ ($topup.id|to_text) ~ ":" ~ ($refunded|to_text)
                    kind        : "refund"
                    paid_delta  : 0 - $debit
                    topup_id    : $topup.id
                    note        : "Stripe refund " ~ $event_ref
                    allow_frozen: true
                  }
                } as $_refund_txn
              }
            }

            db.edit boost_balance_topup {
              field_name = "id"
              field_value = $topup.id
              data = {status: $new_status, remaining_cents: $remaining - $debit}
            } as $_refunded_topup
          }
        }

        var.update $outcome {
          value = "refunded"
        }
      }
    }

    // ---- dispute opened ----
    conditional {
      if ($input.event_type == "charge.dispute.created") {
        db.edit boost_balance_topup {
          field_name = "id"
          field_value = $topup.id
          data = {status: "disputed"}
        } as $_disputed

        db.edit boost_balance_account {
          field_name = "id"
          field_value = $topup.account_id
          data = {
            frozen       : true
            frozen_reason: "Disputed top-up " ~ ($topup.id|to_text)
            frozen_at    : "now"|to_timestamp
          }
        } as $_frozen

        var.update $outcome {
          value = "frozen"
        }
      }
    }

    // ---- dispute closed ----
    conditional {
      if ($input.event_type == "charge.dispute.closed") {
        var $status {
          value = ($input.dispute_status|first_notnull:"")|to_text
        }

        conditional {
          if ($status == "won" || $status == "warning_closed") {
            db.edit boost_balance_topup {
              field_name = "id"
              field_value = $topup.id
              data = {status: "paid"}
            } as $_restored

            db.query boost_balance_topup {
              where = $db.boost_balance_topup.account_id == $topup.account_id && $db.boost_balance_topup.status == "disputed"
              return = {type: "count"}
            } as $still_disputed

            conditional {
              if ($still_disputed == 0) {
                db.edit boost_balance_account {
                  field_name = "id"
                  field_value = $topup.account_id
                  data = {frozen: false, frozen_reason: ""}
                } as $_unfrozen
              }
            }

            var.update $outcome {
              value = "dispute_won"
            }
          }

          elseif ($status == "lost") {
            var $lost_remaining {
              value = $topup.remaining_cents|first_notnull:0
            }

            db.transaction {
              stack {
                conditional {
                  if ($lost_remaining > 0) {
                    function.run "balance/apply" {
                      input = {
                        account_id  : $topup.account_id
                        idem_key    : "chargeback:" ~ ($topup.id|to_text)
                        kind        : "chargeback"
                        paid_delta  : 0 - $lost_remaining
                        topup_id    : $topup.id
                        note        : "Dispute lost " ~ $event_ref
                        allow_frozen: true
                      }
                    } as $_chargeback_txn
                  }
                }

                db.edit boost_balance_topup {
                  field_name = "id"
                  field_value = $topup.id
                  data = {status: "refunded", remaining_cents: 0}
                } as $_lost
              }
            }

            var.update $outcome {
              value = "dispute_lost"
            }
          }
        }
      }
    }
  }

  response = {handled: true, topup_id: $topup.id, outcome: $outcome}
  guid = "4YGVVZ4lLghsXlRHBDhLANiZ2kk"
}
