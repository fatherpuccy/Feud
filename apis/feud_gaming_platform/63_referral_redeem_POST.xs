// Allows a user to redeem a referral code, creating a pending referral record.
query referral_redeem verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // The referral code provided by another user.
    text referral_code filters=trim
  }

  stack {
    // Get the ID of the currently authenticated user (the one being referred).
    var $referred_user_id {
      value = $auth.id
    }
  
    // Find the user who owns the referral code.
    db.get user {
      field_name = "referral_code"
      field_value = $input.referral_code
    } as $referrer_user
  
    // Precondition 1: Ensure the referral code is valid and belongs to a user.
    precondition ($referrer_user != null) {
      error_type = "inputerror"
      error = "Invalid referral code."
    }
  
    // Precondition 2: Prevent a user from referring themselves.
    precondition ($referrer_user.id != $referred_user_id) {
      error_type = "inputerror"
      error = "You cannot refer yourself."
    }
  
    // Get the full record of the user redeeming the code.
    db.get user {
      field_name = "id"
      field_value = $referred_user_id
    } as $current_user_record
  
    // Precondition 3: Ensure the user has not already been referred.
    precondition ($current_user_record.referred_by == null) {
      error_type = "inputerror"
      error = "You have already been referred."
    }
  
    // Use a transaction to ensure both database updates succeed or fail together.
    db.transaction {
      stack {
        // Step 1: Update the referred user's record to link them to the referrer.
        // Also ensure the referred user's own referral_code always stays tied
        // to their username (and not the referrer's code).
        db.edit user {
          field_name = "id"
          field_value = $referred_user_id
          data = {
            referred_by  : $referrer_user.id
            referral_code: $current_user_record.username
          }
        } as $updated_referred_user
      
        // Step 2: Create a new, unapproved referral record.
        // This will be approved later by the post_purchase_logic endpoint.
        db.add referral {
          data = {
            referrer_user_id: $referrer_user.id
            referred_user_id: $referred_user_id
            approved        : false
            retry_granted   : false
            retry_used      : false
          }
        } as $new_referral_log
      }
    }
  
    // Prepare the success response.
    var $response_data {
      value = {
        success         : true
        message         : "Referral code redeemed successfully. Your referrer will receive a retry after your first game pass purchase."
        referrer_id     : $referrer_user.id
        referred_user_id: $referred_user_id
        referral_log_id : $new_referral_log.id
      }
    }
  }

  response = $response_data
}