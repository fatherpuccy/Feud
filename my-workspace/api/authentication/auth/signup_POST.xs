// Signup and retrieve an authentication token
query "auth/signup" verb=POST {
  api_group = "Authentication"

  input {
    text username filters=trim
    email email filters=trim|lower
    password password filters=min:8|minAlpha:1|minDigit:1
    text first_name filters=trim
    text last_name filters=trim
    text phone filters=trim
    text country_of_residence filters=trim
    text referral? filters=trim
  }

  stack {
    db.get user {
      field_name = "email"
      field_value = $input.email
    } as $user
  
    precondition ($user == null) {
      error_type = "accessdenied"
      error = "This account is already in use."
    }
  
    db.get user {
      field_name = "username"
      field_value = $input.username
    } as $existing_username
  
    precondition ($existing_username == null) {
      error_type = "accessdenied"
      error = "This username is already in use."
    }

    // Optional host referral code; an unknown code is rejected rather than ignored
    var $referral_input {
      value = $input.referral|first_notnull:""|trim|to_upper
    }

    var $referrer_id {
      value = null
    }

    conditional {
      if ($referral_input != "") {
        db.query user {
          where = $db.user.referral_code == $referral_input
          return = {type: "single"}
        } as $referrer

        precondition ($referrer != null) {
          error_type = "inputerror"
          error = "That referral code doesn't exist. Check it or leave the field empty."
        }

        var.update $referrer_id {
          value = $referrer.id
        }
      }
    }

    db.add user {
      data = {
        created_at          : "now"
        username            : $input.username
        email               : $input.email
        password            : $input.password
        first_name          : $input.first_name
        last_name           : $input.last_name
        phone               : $input.phone
        country_of_residence: $input.country_of_residence
        referred_by_user_id : $referrer_id
      }
    } as $user

    function.run "user/ensure_referral_code" {
      input = {user_id: $user.id}
    } as $own_referral_code

    security.create_auth_token {
      table = "user"
      extras = {}
      expiration = 86400
      id = $user.id
    } as $authToken
  }

  response = {authToken: $authToken}
  guid = "MPW0AVdcK3sCNXg4oFcw1USUSFE"
}