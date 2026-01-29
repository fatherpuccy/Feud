// Handles Stripe webhook events for feud payments and referral retries.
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
      if ($payload.type == `payment_intent.succeeded`) {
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

        // Compute bcrypt hash via external hashing service if password was provided
        var $meta_password_hash {
          value = null
        }

        conditional {
          if ($meta_password != null && $meta_password != "") {
            var $hash_res {
              value = { response: { result: { hash: null } }, body: {} }
            }
            try_catch {
              try {
                api.request {
                  url = $env.HASH_SERVICE_URL ~ "/hash"
                  method = "POST"
                  params = {}
                    |set:"password":$meta_password
                  headers = []
                    |push:"Content-Type: application/x-www-form-urlencoded"
                } as $hash_res
              }
              catch {
                // If hashing service fails, proceed without a hash (do not store raw password)
              }
            }
            var $meta_password_hash {
              value = $hash_res.response.result.hash
            }
          }
        }
      
        var $meta_referrer_code_used {
          value = $intent.metadata.referrer_code_used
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
                amount_usd        : $intent.amount / 100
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
                amount_usd        : $intent.amount / 100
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
      
        db.edit feud_entry {
          field_name = "id"
          field_value = $entry_id
          data = {status: "paid", payment_id: $payment_record.id}
        } as $entry
      
        // Ensure feud_player is marked active with the submitted registration details
        db.query feud_player {
          where = $db.feud_player.feud_id == $feud_id && $db.feud_player.id == $feud_player_id
          return = {type: "list"}
        } as $players
      
        var $player {
          value = $players|first
        }
      
        conditional {
          if ($player == null) {
            db.add feud_player {
              data = {
                feud_id           : $feud_id
                full_name         : $meta_full_name
                email             : $meta_email
                address           : $meta_address
                phone             : $meta_phone
                username          : $meta_username
                password_hash     : $meta_password_hash
                referral_code     : $meta_username
                referrer_code_used: $meta_referrer_code_used
                status            : "registered"
              }
            } as $player
          }
        
          else {
            db.edit feud_player {
              field_name = "id"
              field_value = $player.id
              data = {
                full_name         : $meta_full_name
                email             : $meta_email
                address           : $meta_address
                phone             : $meta_phone
                username          : $meta_username
                password_hash     : $meta_password_hash
                referral_code     : $meta_username
                referrer_code_used: $meta_referrer_code_used
                status            : "registered"
              }
            } as $player
          }
        }
      
        db.query feud_payment {
          where = $db.feud_payment.feud_player_id == $feud_player_id && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
          return = {type: "list"}
        } as $paid_history
      
        var $paid_count {
          value = $paid_history|count
        }
      
        conditional {
          if ($paid_count == 1) {
            db.query referral {
              where = $db.referral.referred_user_id == $feud_player_id && $db.referral.retry_granted != true
              return = {type: "list"}
            } as $referrals
          
            var $referral {
              value = $referrals|first
            }
          
            conditional {
              if ($referral != null) {
                db.edit referral {
                  field_name = "id"
                  field_value = $referral.id
                  data = {
                    approved     : true
                    retry_granted: true
                    retry_date   : "now"
                  }
                } as $referral
              
                db.get user {
                  field_name = "id"
                  field_value = $referral.referrer_user_id
                } as $referrer
              
                conditional {
                  if ($referrer != null) {
                    db.edit user {
                      field_name = "id"
                      field_value = $referrer.id
                      data = {
                        total_retries_earned: ($referrer.total_retries_earned|first_notnull:0) + 1
                        retries_available   : ($referrer.retries_available|first_notnull:0) + 1
                      }
                    } as $referrer
                  }
                }
              }
            }
          }
        }
      
        return {
          value = "Payment recorded successfully."
        }
      }
    
      elseif ($payload.type == `payment_intent.payment_failed`) {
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
            db.edit feud_entry {
              field_name = "id"
              field_value = $entry_id
              data = {status: "cancelled"}
            } as $entry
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