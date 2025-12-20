// This API endpoint allows an authenticated referrer to grant themselves a retry for a game after successfully referring another user. It verifies the referral and updates the referrer's available retries.
query grant_retry_access verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int referred_user_id
  }

  stack {
    db.query referral {
      where = $db.referral.referrer_user_id == $auth.id && $db.referral.referred_user_id == $input.referred_user_id
      return = {type: "list"}
    } as $valid_referral
  
    conditional {
      if (($valid_referral|count) == 0) {
        return {
          value = {message: "No valid referral found for this user."}
        }
      }
    
      else {
        db.query user {
          where = $db.user.id == $auth.id
          return = {type: "single"}
        } as $referrer_user
      
        db.edit user {
          field_name = "id"
          field_value = $auth.id
          data = {pending_retries: $referrer_user.pending_retries + 1}
        } as $update_user_retries
      
        return {
          value = {
            message        : "Retry granted successfully."
            referrer_id    : $auth.id
            pending_retries: $update_user_retries.pending_retries
          }
        }
      }
    }
  }

  response = null
  tags = ["game_logic"]
}