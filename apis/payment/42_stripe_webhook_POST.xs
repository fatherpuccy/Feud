// Handles Stripe webhook events for feud payments and referral attempts.
query stripe_webhook verb=POST {
  api_group = "Payment"

  input {
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    // Signature validation should be configured in Xano settings if required.
    var $payload {
      value = $raw_input
    }
  
    conditional {
      if ($payload.type == `\`payment_intent.succeeded\``) {
        var $intent {
          value = $payload.data.object
        }
      
        var $entry_id {
          value = $intent.metadata.entry_id|to_int
        }
      
        var $feud_id {
          value = $intent.metadata.feud_id|to_int
        }
      
        var $feud_player_id {
          value = $intent.metadata.feud_player_id
            |to_int
            |first_notnull:$intent.metadata.player_id
            |to_int
            |first_notnull:$intent.metadata.user_id
            |to_int
        }
      
        var $meta_full_name {
          value = $intent.metadata.full_name
        }
      
        var $meta_email {
          value = $intent.metadata.email
        }
      
        var $meta_address {
          value = $intent.metadata.address
        }
      
        var $meta_phone {
          value = $intent.metadata.phone
        }
      
        var $meta_username {
          value = $intent.metadata.username
        }
      
        var $meta_password {
          value = $intent.metadata.password
        }
      
        var $meta_referrer_code_used {
          value = $intent.metadata.referrer_code_used
        }
      
        function.run "payment/normalize_currency" {
          input = {currency: $intent.currency}
        } as $currency_info
      
        var $currency_multiplier {
          value = 100
        }
      
        conditional {
          if ($currency_info.exponent == 0) {
            var.update $currency_multiplier {
              value = 1
            }
          }
        }
      
        var $amount_major {
          value = $intent.amount / $currency_multiplier
        }
      
        conditional {
          if ($currency_info.exponent == 2) {
            var.update $amount_major {
              value = ($intent.amount / $currency_multiplier)|round:2
            }
          }
        }
      
        db.get feud_payment {
          field_name = "provider_ref"
          field_value = $intent.id
        } as $payment_record
      
        conditional {
          if ($payment_record == null) {
            db.add feud_payment {
              data = {
                feud_id           : $feud_id
                entry_id          : $entry_id
                feud_player_id    : $feud_player_id
                amount            : $amount_major
                currency          : $currency_info.currency
                status            : "held"
                provider_ref      : $intent.id
                full_name         : $meta_full_name
                email             : $meta_email
                address           : $meta_address
                phone             : $meta_phone
                username          : $meta_username
                referral_code     : $meta_username
                referrer_code_used: $meta_referrer_code_used
              }
            } as $payment_record
          }
        
          else {
            db.edit feud_payment {
              field_name = "id"
              field_value = $payment_record.id
              data = {
                status            : "held"
                amount            : $amount_major
                currency          : $currency_info.currency
                full_name         : $meta_full_name
                email             : $meta_email
                address           : $meta_address
                phone             : $meta_phone
                username          : $meta_username
                referral_code     : $meta_username
                referrer_code_used: $meta_referrer_code_used
              }
            } as $payment_record
          }
        }
      
        // Ensure feud_player exists before granting attempts
        db.query feud_player {
          where = $db.feud_player.feud_id == $feud_id && $db.feud_player.id == $feud_player_id
          return = {type: "list"}
        } as $players
      
        var $player {
          value = $players|first
        }
      
        var $player_missing {
          value = false
        }
      
        conditional {
          if ($player == null) {
            var.update $player_missing {
              value = true
            }
          }
        }
      
        conditional {
          if ($player_missing != true) {
            // Grant an attempt to the paying player
            db.edit feud_player {
              field_name = "id"
              field_value = $player.id
              data = {
                attempts_available: ($player.attempts_available|first_notnull:0) + 1
              }
            } as $player
          
            // Referral bonus: grant an attempt to the referrer based on the stored referrer code
            var $referrer_code_used {
              value = $player.referrer_code_used|trim
            }
          
            conditional {
              if ($referrer_code_used != null && $referrer_code_used != "") {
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
      
        db.query feud_payment {
          where = $db.feud_payment.feud_player_id == $feud_player_id && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
          return = {type: "list"}
        } as $paid_history
      
        var $paid_count {
          value = $paid_history|count
        }
      
        // Mark entry as paid only on first successful payment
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
          if ($entry_to_update == null) {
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
          if ($player_missing != true && $paid_count == 1 && $entry_to_update != null && $entry_to_update.status != "paid") {
            db.edit feud_entry {
              field_name = "id"
              field_value = $entry_to_update.id
              data = {status: "paid"}
            } as $entry
          }
        }
      
        // Update feud's players_count and revenue totals
        db.get feud {
          field_name = "id"
          field_value = $feud_id
        } as $feud_record
      
        // Count all paid players for this feud
        db.query feud_entry {
          where = $db.feud_entry.feud_id == $feud_id && $db.feud_entry.status == "paid"
          return = {type: "count"}
        } as $paid_player_count
      
        // Count all registered players for this feud.
        // players_count should reflect participants who registered, not only paid entries.
        db.query feud_player {
          where = $db.feud_player.feud_id == $feud_id
          return = {type: "count"}
        } as $registered_player_count
      
        // Calculate total revenue for this feud in its entry fee currency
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
      
        // Update feud with total registered players and revenue.
        // Use feud's entry_fee_currency since all players pay in that currency.
        db.edit feud {
          field_name = "id"
          field_value = $feud_id
          data = {
            players_count   : $registered_player_count
            revenue_amount  : $total_feud_revenue
            revenue_currency: $feud_record.entry_fee_currency|first_notnull:$currency_info.currency
          }
        } as $updated_feud
      
        var $success_message {
          value = "Payment recorded successfully."
        }
      
        conditional {
          if ($player_missing) {
            var.update $success_message {
              value = "Payment recorded, but player registration was not found."
            }
          }
        }
      
        return {
          value = $success_message
        }
      }
    
      elseif ($payload.type == `\`payment_intent.payment_failed\``) {
        var $intent {
          value = $payload.data.object
        }
      
        var $entry_id {
          value = $intent.metadata.entry_id|to_int
        }
      
        db.get feud_payment {
          field_name = "provider_ref"
          field_value = $intent.id
        } as $payment_record
      
        conditional {
          if ($payment_record != null) {
            db.edit feud_payment {
              field_name = "id"
              field_value = $payment_record.id
              data = {status: "failed"}
            } as $payment_record
          }
        }
      
        conditional {
          if ($entry_id != null) {
            db.get feud_entry {
              field_name = "id"
              field_value = $entry_id
            } as $entry
          
            conditional {
              if ($entry != null && $entry.status != "paid") {
                db.edit feud_entry {
                  field_name = "id"
                  field_value = $entry_id
                  data = {status: "cancelled"}
                } as $entry
              }
            }
          }
        }
      
        return {
          value = "Payment failed."
        }
      }
    
      else {
        return {
          value = "Event type not handled: " ~ $payload.type
        }
      }
    }
  }

  response = {status: "success"}
  tags = ["payment"]
}