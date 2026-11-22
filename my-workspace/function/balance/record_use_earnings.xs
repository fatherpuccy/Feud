// Hourly (from payout/run_record_earnings): turn paid boost uses into host
// earnings, and undo earnings from top-ups that were refunded or lost to a
// dispute. docs/boost_balance_spec.md 3.7.
//
// Each boost_balance_spend row is the slice of one use paid from one top-up.
// Its earnings follow the existing sale rules (payout/record_sale_earnings):
// the feud's host gets 60% of net, a host referrer 5% on the referred host's
// first revenue feud, and both are held 7 days. Net comes from Stripe's
// balance transaction for the top-up's charge, which is in the Stripe
// account's settlement currency (CAD), so a slice's gross/fee/net are that
// transaction's figures scaled by slice / top-up amount.
//
// Free-credit spends have no slices and earn no one anything.
function "balance/record_use_earnings" {
  input {
    text session_prefix filters=trim
    int start_ms?
    bool recording_allowed?
  }

  stack {
    var $recorded {
      value = 0
    }

    var $reversed {
      value = 0
    }

    var $skipped {
      value = 0
    }

    var $failures {
      value = []
    }

    // 1. Earnings from refunded top-ups are cancelled, or clawed back if paid.
    db.query boost_balance_topup {
      where = $db.boost_balance_topup.status == "refunded"
      return = {type: "list"}
    } as $refunded_topups

    foreach ($refunded_topups) {
      each as $rt {
        var $rt_charge {
          value = ($rt.charge_id|first_notnull:"")|to_text
        }

        conditional {
          if ($rt_charge != "") {
            db.query boost_earning {
              where = $db.boost_earning.purchase_kind == "use" && $db.boost_earning.charge_id == $rt_charge && ($db.boost_earning.status == "held" || $db.boost_earning.status == "available" || $db.boost_earning.status == "paid")
              return = {type: "list"}
            } as $to_undo

            foreach ($to_undo) {
              each as $e {
                var $next_status {
                  value = "reversed"
                }

                conditional {
                  if ($e.status == "paid") {
                    var.update $next_status {
                      value = "clawed_back"
                    }
                  }
                }

                db.edit boost_earning {
                  field_name = "id"
                  field_value = $e.id
                  data = {status: $next_status}
                } as $_undone

                var.update $reversed {
                  value = $reversed + 1
                }
              }
            }
          }
        }
      }
    }

    // 2. Record earnings for slices not processed yet.
    conditional {
      if ($input.recording_allowed == true) {
        db.query boost_balance_spend {
          where = $db.boost_balance_spend.earning_done == null || $db.boost_balance_spend.earning_done == false
          sort = {boost_balance_spend.id: "asc"}
          return = {type: "list"}
        } as $slices

        var $start_ms {
          value = $input.start_ms|first_notnull:0
        }

        foreach ($slices) {
          each as $slice {
            try_catch {
              try {
                db.get boost_balance_topup {
                  field_name = "id"
                  field_value = $slice.topup_id
                } as $topup

                var $session_id {
                  value = ($topup.provider_session_id|first_notnull:"")|to_text
                }

                var $topup_paid_ms {
                  value = $topup.paid_at|first_notnull:0
                }

                // "earn": record now. "never": mark done with no earnings.
                // "wait": leave for a later run (a dispute still open).
                var $decision {
                  value = "earn"
                }

                conditional {
                  if ($topup.status == "refunded") {
                    var.update $decision {
                      value = "never"
                    }
                  }

                  elseif ($topup.status == "disputed") {
                    var.update $decision {
                      value = "wait"
                    }
                  }

                  elseif ($session_id|starts_with:$input.session_prefix) {
                    conditional {
                      if ($topup_paid_ms < $start_ms) {
                        var.update $decision {
                          value = "never"
                        }
                      }
                    }
                  }

                  else {
                    // A sandbox top-up under the live key (or the reverse).
                    var.update $decision {
                      value = "never"
                    }
                  }
                }

                conditional {
                  if ($decision == "never") {
                    db.edit boost_balance_spend {
                      field_name = "id"
                      field_value = $slice.id
                      data = {earning_done: true}
                    } as $_never

                    var.update $skipped {
                      value = $skipped + 1
                    }
                  }

                  elseif ($decision == "earn") {
                    var $net_total {
                      value = $topup.net_cents|first_notnull:0
                    }

                    var $gross_total {
                      value = $topup.gross_cents|first_notnull:0
                    }

                    var $settle_currency {
                      value = ($topup.settle_currency|first_notnull:"")|to_text
                    }

                    var $charge_id {
                      value = ($topup.charge_id|first_notnull:"")|to_text
                    }

                    // First use of this top-up: fetch its settled figures once.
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

                    var $slice_net {
                      value = ($slice.amount_cents * $net_total / $topup.amount_cents)|floor
                    }

                    var $slice_gross {
                      value = ($slice.amount_cents * $gross_total / $topup.amount_cents)|floor
                    }

                    var $slice_fee {
                      value = $slice_gross - $slice_net
                    }

                    var $available_at {
                      value = $slice.created_at|add_secs_to_timestamp:604800
                    }

                    db.get feud {
                      field_name = "id"
                      field_value = $slice.feud_id
                    } as $feud

                    precondition ($feud != null) {
                      error_type = "notfound"
                      error = "Feud not found"
                    }

                    var $host_share {
                      value = ($slice_net * 60 / 100)|floor
                    }

                    db.add boost_earning {
                      data = {
                        purchase_kind    : "use"
                        purchase_id      : $slice.id
                        feud_id          : $feud.id
                        recipient_user_id: $feud.user_id
                        role             : "host"
                        charge_id        : $charge_id
                        gross_cents      : $slice_gross
                        fee_cents        : $slice_fee
                        net_cents        : $slice_net
                        currency         : $settle_currency
                        amount_cents     : $host_share
                        available_at     : $available_at
                        status           : "held"
                      }
                    } as $_host_row

                    var.update $recorded {
                      value = $recorded + 1
                    }

                    db.get user {
                      field_name = "id"
                      field_value = $feud.user_id
                      output = ["id", "referred_by_user_id"]
                    } as $host

                    var $host_referrer_id {
                      value = $host.referred_by_user_id|first_notnull:0
                    }

                    conditional {
                      if ($host_referrer_id > 0) {
                        function.run "referral/first_revenue_feud" {
                          input = {user_id: $host.id}
                        } as $first_feud_id

                        conditional {
                          if ($first_feud_id == $feud.id) {
                            var $referrer_share {
                              value = ($slice_net * 5 / 100)|floor
                            }

                            db.add boost_earning {
                              data = {
                                purchase_kind    : "use"
                                purchase_id      : $slice.id
                                feud_id          : $feud.id
                                recipient_user_id: $host_referrer_id
                                role             : "referrer"
                                charge_id        : $charge_id
                                gross_cents      : $slice_gross
                                fee_cents        : $slice_fee
                                net_cents        : $slice_net
                                currency         : $settle_currency
                                amount_cents     : $referrer_share
                                available_at     : $available_at
                                status           : "held"
                              }
                            } as $_referrer_row

                            var.update $recorded {
                              value = $recorded + 1
                            }
                          }
                        }
                      }
                    }

                    db.edit boost_balance_spend {
                      field_name = "id"
                      field_value = $slice.id
                      data = {earning_done: true}
                    } as $_done
                  }
                }
              }

              catch {
                array.push $failures {
                  value = {spend_id: $slice.id, error: $error.message}
                }
              }
            }
          }
        }
      }
    }
  }

  response = {
    use_recorded: $recorded
    use_reversed: $reversed
    use_skipped : $skipped
    use_failures: $failures
  }
  guid = "ookTEP4uaIUDycCVj9vh5uSLNBc"
}
