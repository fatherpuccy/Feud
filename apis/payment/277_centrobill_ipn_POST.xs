// Handles Centrobill IPN (Instant Payment Notification) callbacks for feud payments and referral attempts.
query centrobill_ipn verb=POST {
  api_group = "Payment"

  input {
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    var $payment {
      value = $raw_input.payment
    }
  
    var $consumer {
      value = $raw_input.consumer
    }
  
    var $metadata {
      value = $raw_input.metadata
    }
  
    var $order_id {
      value = ($payment.orderId|first_notnull:"")|to_text|trim
    }
  
    var $transaction_id {
      value = ($payment.transactionId|first_notnull:"")|to_text|trim
    }
  
    var $payment_code {
      value = ($payment.code|first_notnull:"")|to_text|trim
    }
  
    var $payment_status {
      value = ($payment.status|first_notnull:"")|to_text|trim
    }
  
    var $payment_description {
      value = ($payment.description|first_notnull:"")|to_text|trim
    }
  
    var $payment_amount {
      value = $payment.amount|first_notnull:0
    }
  
    var $payment_currency_raw {
      value = ($payment.currency|first_notnull:"USD")|to_text|trim
    }
  
    var $meta_feud_id {
      value = ($metadata.feud_id|first_notnull:"")|to_text|trim
    }
  
    var $meta_feud_player_id {
      value = ($metadata.feud_player_id|first_notnull:"")|to_text|trim
    }
  
    var $meta_entry_id {
      value = ($metadata.entry_id|first_notnull:"")|to_text|trim
    }
  
    var $meta_username {
      value = ($metadata.username|first_notnull:"")|to_text|trim
    }
  
    var $meta_referrer_code_used {
      value = ($metadata.referrer_code_used|first_notnull:"")|to_text|trim
    }
  
    var $feud_id {
      value = $meta_feud_id|to_int
    }
  
    var $feud_player_id {
      value = $meta_feud_player_id|to_int
    }
  
    var $entry_id {
      value = null
    }
  
    conditional {
      if ($meta_entry_id != "" && $meta_entry_id != "null") {
        var.update $entry_id {
          value = $meta_entry_id|to_int
        }
      }
    }
  
    function.run "payment/normalize_currency" {
      input = {currency: $payment_currency_raw|to_lower}
    } as $currency_info
  
    var $is_success {
      value = $payment_code == "0" || $payment_status == "success"
    }
  
    var $is_fail {
      value = $payment_status == "fail"
    }
  
    // ===== SUCCESS PATH =====
    conditional {
      if ($is_success) {
        // Idempotency: check if already processed
        var $already_processed {
          value = false
        }
      
        conditional {
          if ($transaction_id != "") {
            db.query feud_payment {
              where = $db.feud_payment.provider_transaction_id == $transaction_id && $db.feud_payment.provider == "centrobill"
              return = {type: "list"}
            } as $tx_matches
          
            var $existing_payment {
              value = $tx_matches|first
            }
          
            conditional {
              if ($existing_payment != null && ($existing_payment.status == "held" || $existing_payment.status == "released")) {
                var.update $already_processed {
                  value = true
                }
              }
            }
          }
        }
      
        conditional {
          if ($already_processed != true) {
            // Find the pending payment row created at checkout time
            var $payment_record {
              value = null
            }
          
            conditional {
              if ($order_id != "") {
                db.query feud_payment {
                  where = $db.feud_payment.provider_order_id == $order_id && $db.feud_payment.provider == "centrobill"
                  return = {type: "list"}
                } as $order_matches
              
                var.update $payment_record {
                  value = $order_matches|first
                }
              }
            }
          
            // Fallback: match by feud + player + authorized status
            conditional {
              if ($payment_record == null && $feud_id != null && $feud_player_id != null) {
                db.query feud_payment {
                  where = $db.feud_payment.feud_id == $feud_id && $db.feud_payment.feud_player_id == $feud_player_id && $db.feud_payment.status == "authorized" && $db.feud_payment.provider == "centrobill"
                  return = {type: "list"}
                } as $pending_matches
              
                var.update $payment_record {
                  value = $pending_matches|first
                }
              }
            }
          
            conditional {
              if ($payment_record != null) {
                db.edit feud_payment {
                  field_name = "id"
                  field_value = $payment_record.id
                  data = {
                    status                 : "held"
                    amount                 : $payment_amount
                    currency               : $currency_info.currency
                    provider_order_id      : $order_id
                    provider_transaction_id: $transaction_id
                    provider_status_code   : $payment_code
                    provider_status_text   : $payment_description
                    provider_payload_raw   : $raw_input
                  }
                } as $payment_record
              }
            
              else {
                db.add feud_payment {
                  data = {
                    feud_id                : $feud_id
                    entry_id               : $entry_id
                    feud_player_id         : $feud_player_id
                    amount                 : $payment_amount
                    currency               : $currency_info.currency
                    status                 : "held"
                    provider               : "centrobill"
                    provider_ref           : $order_id
                    provider_order_id      : $order_id
                    provider_transaction_id: $transaction_id
                    provider_status_code   : $payment_code
                    provider_status_text   : $payment_description
                    provider_payload_raw   : $raw_input
                    username               : $meta_username
                    referral_code          : $meta_username
                    referrer_code_used     : $meta_referrer_code_used
                  }
                } as $payment_record
              }
            }
          
            // --- Grant attempt to paying player ---
            db.query feud_player {
              where = $db.feud_player.feud_id == $feud_id && $db.feud_player.id == $feud_player_id
              return = {type: "list"}
            } as $players
          
            var $player {
              value = $players|first
            }
          
            conditional {
              if ($player != null) {
                db.edit feud_player {
                  field_name = "id"
                  field_value = $player.id
                  data = {
                    attempts_available: ($player.attempts_available|first_notnull:0) + 1
                  }
                } as $player
              
                // --- Referral bonus: grant attempt to the referrer ---
                var $referrer_code_used {
                  value = ($player.referrer_code_used|first_notnull:"")|trim
                }
              
                conditional {
                  if ($referrer_code_used != "") {
                    db.query feud_player {
                      where = $db.feud_player.feud_id == $feud_id && ($db.feud_player.referral_code == $referrer_code_used || $db.feud_player.username == $referrer_code_used) && $db.feud_player.id != $player.id
                      return = {type: "list"}
                    } as $referrer_players
                  
                    var $referrer_player {
                      value = $referrer_players|first
                    }
                  
                    conditional {
                      if ($referrer_player != null) {
                        db.edit feud_player {
                          field_name = "id"
                          field_value = $referrer_player.id
                          data = {
                            attempts_available: ($referrer_player.attempts_available|first_notnull:0) + 1
                          }
                        } as $referrer_player
                      }
                    }
                  }
                }
              }
            }
          
            // --- Mark entry as paid on first successful payment ---
            db.query feud_payment {
              where = $db.feud_payment.feud_player_id == $feud_player_id && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
              return = {type: "list"}
            } as $paid_history
          
            var $paid_count {
              value = $paid_history|count
            }
          
            var $entry_to_update {
              value = null
            }
          
            conditional {
              if ($entry_id != null) {
                db.get feud_entry {
                  field_name = "id"
                  field_value = $entry_id
                } as $entry_lookup
              
                var.update $entry_to_update {
                  value = $entry_lookup
                }
              }
            }
          
            conditional {
              if ($entry_to_update == null && $feud_id != null && $feud_player_id != null) {
                db.query feud_entry {
                  where = $db.feud_entry.feud_id == $feud_id && $db.feud_entry.feud_player_id == $feud_player_id
                  return = {type: "list"}
                } as $entries_for_player
              
                var.update $entry_to_update {
                  value = $entries_for_player|first
                }
              }
            }
          
            conditional {
              if ($player != null && $paid_count == 1 && $entry_to_update != null && $entry_to_update.status != "paid") {
                db.edit feud_entry {
                  field_name = "id"
                  field_value = $entry_to_update.id
                  data = {status: "paid"}
                } as $entry_updated
              }
            }
          
            // --- Update feud revenue and player counts ---
            db.get feud {
              field_name = "id"
              field_value = $feud_id
            } as $feud_record
          
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $feud_id && $db.feud_entry.status == "paid"
              return = {type: "count"}
            } as $paid_player_count
          
            db.query feud_player {
              where = $db.feud_player.feud_id == $feud_id
              return = {type: "count"}
            } as $registered_player_count
          
            db.query feud_payment {
              where = $db.feud_payment.feud_id == $feud_id && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
              return = {type: "list", paging: {page: 1, per_page: 1000}}
            } as $all_payments
          
            var $total_feud_revenue {
              value = 0
            }
          
            foreach ($all_payments.items ?? $all_payments ?? []) {
              each as $pmt {
                var.update $total_feud_revenue {
                  value = $total_feud_revenue + ($pmt.amount|first_notnull:0)
                }
              }
            }
          
            db.edit feud {
              field_name = "id"
              field_value = $feud_id
              data = {
                players_count   : $registered_player_count
                revenue_amount  : $total_feud_revenue
                revenue_currency: $feud_record.entry_fee_currency|first_notnull:$currency_info.currency
              }
            } as $updated_feud
          }
        }
      }
    }
  
    // ===== FAILURE PATH =====
    conditional {
      if ($is_fail) {
        var $failed_payment_record {
          value = null
        }
      
        conditional {
          if ($transaction_id != "") {
            db.query feud_payment {
              where = $db.feud_payment.provider_transaction_id == $transaction_id && $db.feud_payment.provider == "centrobill"
              return = {type: "list"}
            } as $fail_tx_matches
          
            var.update $failed_payment_record {
              value = $fail_tx_matches|first
            }
          }
        }
      
        conditional {
          if ($failed_payment_record == null && $order_id != "") {
            db.query feud_payment {
              where = $db.feud_payment.provider_order_id == $order_id && $db.feud_payment.provider == "centrobill"
              return = {type: "list"}
            } as $fail_order_matches
          
            var.update $failed_payment_record {
              value = $fail_order_matches|first
            }
          }
        }
      
        conditional {
          if ($failed_payment_record == null && $feud_id != null && $feud_player_id != null) {
            db.query feud_payment {
              where = $db.feud_payment.feud_id == $feud_id && $db.feud_payment.feud_player_id == $feud_player_id && $db.feud_payment.status == "authorized" && $db.feud_payment.provider == "centrobill"
              return = {type: "list"}
            } as $fail_pending_matches
          
            var.update $failed_payment_record {
              value = $fail_pending_matches|first
            }
          }
        }
      
        conditional {
          if ($failed_payment_record != null) {
            db.edit feud_payment {
              field_name = "id"
              field_value = $failed_payment_record.id
              data = {
                status                 : "failed"
                provider_order_id      : $order_id
                provider_transaction_id: $transaction_id
                provider_status_code   : $payment_code
                provider_status_text   : $payment_description
                provider_payload_raw   : $raw_input
              }
            } as $failed_payment_record
          }
        }
      
        conditional {
          if ($entry_id != null) {
            db.get feud_entry {
              field_name = "id"
              field_value = $entry_id
            } as $fail_entry
          
            conditional {
              if ($fail_entry != null && $fail_entry.status != "paid") {
                db.edit feud_entry {
                  field_name = "id"
                  field_value = $entry_id
                  data = {status: "cancelled"}
                } as $fail_entry
              }
            }
          }
        }
      }
    }
  }

  response = {status: "ok"}
  tags = ["payment"]
}