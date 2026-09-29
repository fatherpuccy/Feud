// Sign in/up with Google ID token and return auth token
query "auth/google" verb=POST {
  api_group = "Authentication"

  input {
    text id_token filters=trim|min:1

    // Host referral code, only used when this sign-in creates a new account
    text referral? filters=trim

    // True when the person clicked "I don't have a referral code"
    bool skip_referral?

    // Sent by frontends that can show the referral prompt; older clients
    // that omit it keep creating the account straight away
    bool ask_referral?
  }

  stack {
    try_catch {
      try {
        api.request {
          url = "https://oauth2.googleapis.com/tokeninfo?id_token=" ~ $input.id_token
          method = "GET"
          headers = []|push:"Accept: application/json"
          timeout = 20
        } as $google_response
      
        precondition ($google_response.response.status >= 200 && $google_response.response.status < 300) {
          error_type = "accessdenied"
          error = "Invalid Google credential."
        }
      }
    
      catch {
        throw {
          name = "ServiceUnavailable"
          value = "Google authentication is temporarily unavailable. Please try again later."
        }
      }
    }
  
    var $google_payload {
      value = $google_response.response.result
    }
  
    var $google_sub {
      value = (($google_payload.sub|first_notnull:"")|to_text)|trim
    }
  
    var $google_email {
      value = (($google_payload.email|first_notnull:"")|to_text)|trim
    }
  
    var $google_issuer {
      value = (($google_payload.iss|first_notnull:"")|to_text)|trim
    }
  
    var $google_audience {
      value = (($google_payload.aud|first_notnull:"")|to_text)|trim
    }
  
    var $google_email_verified {
      value = (($google_payload.email_verified|first_notnull:"")|to_text)|trim
    }
  
    precondition ($google_sub != "" && $google_email != "") {
      error_type = "accessdenied"
      error = "Google account payload is missing required identity fields."
    }
  
    precondition ($google_issuer == "accounts.google.com" || $google_issuer == "https://accounts.google.com") {
      error_type = "accessdenied"
      error = "Invalid Google issuer."
    }
  
    var $expected_google_client_id {
      value = (($env.REACT_APP_GOOGLE_CLIENT_ID|first_notnull:$env.GOOGLE_CLIENT_ID|first_notnull:"")|to_text)|trim
    }
  
    precondition ($expected_google_client_id != "") {
      error_type = "badrequest"
      error = "Google sign-in is not configured."
    }
  
    precondition ($google_audience == $expected_google_client_id) {
      error_type = "accessdenied"
      error = "Google client mismatch."
    }
  
    precondition ($google_email_verified == "true" || $google_email_verified == "TRUE" || $google_email_verified == "1") {
      error_type = "accessdenied"
      error = "Google email is not verified."
    }
  
    db.query user {
      where = $db.user.google_sub == $google_sub
      return = {type: "single"}
    } as $user
  
    var $is_new_user {
      value = false
    }

    var $needs_referral {
      value = false
    }

    var $referral_input {
      value = $input.referral|first_notnull:""|trim|to_upper
    }

    var $referrer_id {
      value = null
    }
  
    conditional {
      if ($user == null) {
        db.get user {
          field_name = "email"
          field_value = $google_email
        } as $existing_by_email
      
        conditional {
          if ($existing_by_email != null) {
            precondition ($existing_by_email.google_sub == null || $existing_by_email.google_sub == "" || $existing_by_email.google_sub == $google_sub) {
              error_type = "accessdenied"
              error = "This email is already linked to another Google account."
            }
          
            db.edit user {
              field_name = "id"
              field_value = $existing_by_email.id
              data = {google_sub: $google_sub}
            } as $user
          }
        
          else {
            // New account: only create it once the person has entered a
            // referral code or clicked "I don't have a referral code".
            conditional {
              if ($input.ask_referral == true && $referral_input == "" && $input.skip_referral != true) {
                var.update $needs_referral {
                  value = true
                }
              }

              else {
            conditional {
              if ($referral_input != "") {
                db.query user {
                  where = $db.user.referral_code == $referral_input
                  return = {type: "single"}
                } as $referrer

                precondition ($referrer != null) {
                  error_type = "inputerror"
                  error = "That referral code doesn't exist. Check it or continue without one."
                }

                var.update $referrer_id {
                  value = $referrer.id
                }
              }
            }

            security.create_password {
              character_count = 32
              require_lowercase = true
              require_uppercase = true
              require_digit = true
              require_symbol = true
              symbol_whitelist = "!@#$%^&*_-+=?"
            } as $generated_password
          
            var $candidate_username {
              value = "g_" ~ $google_sub
            }
          
            db.get user {
              field_name = "username"
              field_value = $candidate_username
            } as $existing_candidate_username
          
            var $final_username {
              value = $candidate_username
            }
          
            conditional {
              if ($existing_candidate_username != null) {
                var.update $final_username {
                  value = "g_" ~ ("now"|to_timestamp|to_text)
                }
              }
            }
          
            var $google_given_name {
              value = (($google_payload.given_name|first_notnull:"")|to_text)|trim
            }
          
            var $google_family_name {
              value = (($google_payload.family_name|first_notnull:"")|to_text)|trim
            }
          
            var $google_picture {
              value = (($google_payload.picture|first_notnull:"")|to_text)|trim
            }
          
            var $profile_picture_payload {
              value = null
            }
          
            conditional {
              if ($google_picture != "") {
                var.update $profile_picture_payload {
                  value = {url: $google_picture}
                }
              }
            }
          
            db.add user {
              data = {
                created_at          : "now"
                username            : $final_username
                google_sub          : $google_sub
                email               : $google_email
                password            : $generated_password
                first_name          : $google_given_name|first_notempty:"Google"
                last_name           : $google_family_name|first_notempty:"User"
                phone               : ""
                country_of_residence: ""
                address_line1       : ""
                address_line2       : ""
                city                : ""
                state_region        : ""
                postal_code         : ""
                profile_picture     : $profile_picture_payload
                referred_by_user_id : $referrer_id
              }
            } as $user

            var.update $is_new_user {
              value = true
            }

            function.run "user/ensure_referral_code" {
              input = {user_id: $user.id}
            } as $own_referral_code
              }
            }
          }
        }
      }
    }
  
    // No account yet: tell the frontend to ask for a referral code
    var $out {
      value = {needs_referral: true, is_new_user: true}
    }

    conditional {
      if ($needs_referral == false) {
        precondition ($user.moderation_status == null || $user.moderation_status != "closed") {
          error_type = "accessdenied"
          error = "Account is closed."
        }

        security.create_auth_token {
          table = "user"
          extras = {}
          expiration = 86400
          id = $user.id
        } as $authToken

        var.update $out {
          value = {authToken: $authToken, is_new_user: $is_new_user}
        }
      }
    }
  }

  response = $out
  guid = "reVST7Gw3_y0CWxupBp-A366OtQ"
}