// Internal endpoint to handle logic after a game pass purchase, such as granting referral retries.
query post_purchase_logic verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    // The ID of the user who purchased the game pass.
    int user_id
  
    // The ID of the game for which the pass was purchased.
    int game_id
  }

  stack {
    // Security: Ensure this endpoint is only called by our internal services.
    var $provided_key {
      value = $env.$http_headers["x-internal-api-key"]
    }
  
    precondition ($provided_key == $env.INTERNAL_API_KEY) {
      error_type = "accessdenied"
      error = "Unauthorized access."
    }
  
    // Check if the purchasing user was referred.
    db.get referral {
      field_name = "referred_user_id"
      field_value = $input.user_id
    } as $referral
  
    // If a referral exists and it has not been approved yet, process it.
    conditional {
      if ($referral != null && $referral.approved == false) {
        // Use a transaction to ensure all database updates succeed or fail together.
        // Grant retry to referrer and mark referral as approved.
        db.transaction {
          stack {
            // 1. Mark the referral as approved and retry granted.
            db.edit referral {
              field_name = "id"
              field_value = $referral.id
              data = {
                approved     : true
                retry_granted: true
                retry_date   : "now"
              }
            } as $updated_referral
          
            // 2. Log the grant in the retry ledger.
            db.add retry_ledger {
              data = {
                user           : $referral.referrer_user_id
                referral       : $referral.id
                retries_granted: 1
              }
            } as $ledger_entry
          
            // 3. Update the referrer's user record with the new retry.
            // First, get the referrer's current retry counts.
            db.get user {
              field_name = "id"
              field_value = $referral.referrer_user_id
            } as $referrer_user
          
            // Then, update the counts.
            db.edit user {
              field_name = "id"
              field_value = $referral.referrer_user_id
              data = {
                total_retries_earned: ($referrer_user.total_retries_earned|first_notnull:0) + 1
                retries_available   : ($referrer_user.retries_available|first_notnull:0) + 1
              }
            } as $updated_referrer_user
          }
        }
      
        var $result_message {
          value = "Referral approved. Retry granted to referrer ID: " ~ $referral.referrer_user_id
        }
      }
    
      else {
        var $result_message {
          value = "No pending referral found for this user."
        }
      }
    }
  }

  response = {success: true, message: $result_message}
}