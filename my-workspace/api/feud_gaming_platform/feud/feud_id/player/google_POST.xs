// Register or log in a feud player using a Google Sign-In ID token.
// Existing players (matched by google_sub, falling back to email) get a fresh
// session token immediately. New players must supply username + phone to
// complete registration; until then the endpoint responds needs_phone=true
// without creating any record.
query "feud/{feud_id}/player/google" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text id_token filters=trim|min:1
    text username? filters=trim
    text phone? filters=trim
  
    // Optional referral code (another player's username in this feud), sent with
    // username + phone when a new player completes registration.
    text referrer_code_used? filters=trim
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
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
      value = ((($google_payload.email|first_notnull:"")|to_text)|trim)|to_lower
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
  
    var $google_given_name {
      value = (($google_payload.given_name|first_notnull:"")|to_text)|trim
    }
  
    var $google_family_name {
      value = (($google_payload.family_name|first_notnull:"")|to_text)|trim
    }
  
    var $google_display_name {
      value = (($google_payload.name|first_notnull:"")|to_text)|trim
    }
  
    var $google_combined_name {
      value = ($google_given_name ~ " " ~ $google_family_name)|trim
    }
  
    var $google_full_name {
      value = ($google_display_name|first_notempty:$google_combined_name)|first_notempty:$google_email
    }
  
    // Match an existing registration for this feud by Google identity first.
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.google_sub == $google_sub
      return = {type: "single"}
    } as $player
  
    conditional {
      if ($player == null) {
        // Fall back to the verified Google email so players who originally
        // registered with email + password can log in via Google too.
        db.query feud_player {
          where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.email == $google_email
          return = {type: "single"}
        } as $player_by_email
      
        conditional {
          if ($player_by_email != null) {
            precondition ($player_by_email.google_sub == null || $player_by_email.google_sub == "" || $player_by_email.google_sub == $google_sub) {
              error_type = "accessdenied"
              error = "This email is already linked to another Google account."
            }
          
            db.edit feud_player {
              field_name = "id"
              field_value = $player_by_email.id
              data = {google_sub: $google_sub}
            } as $player
          }
        }
      }
    }
  
    conditional {
      if ($player != null) {
        // Returning player: issue a fresh session token, no phone prompt.
        var $session_token {
          value = (($player.id|to_text) ~ "-" ~ ("now"|to_ms|to_text))|sha256
        }
      
        db.edit feud_player {
          field_name = "id"
          field_value = $player.id
          data = {session_token: $session_token}
        } as $__
      
        var $resp {
          value = ```
            {
              success    : true
              needs_phone: false
              id         : $player.id
              session_token: $session_token
              player     : {
                id                : $player.id
                feud_id           : $player.feud_id
                full_name         : $player.full_name
                email             : $player.email
                phone             : $player.phone
                username          : $player.username
                profile_picture   : $player.profile_picture
                referral_code     : $player.referral_code
                attempts_available: $player.attempts_available|first_notnull:0
                score_time_ms     : $player.score_time_ms
                status            : $player.status
                created_at        : $player.created_at
                session_token     : $session_token
              }
            }
            ```
        }
      }
    
      else {
        var $phone_clean {
          value = (($input.phone|first_notnull:"")|to_text)|trim
        }
      
        var $username_clean {
          value = (($input.username|first_notnull:"")|to_text)|trim
        }
      
        conditional {
          if ($phone_clean == "" || $username_clean == "") {
            // First-time Google registrant: ask the client to collect
            // username + phone before creating anything.
            var $resp {
              value = {
                success    : true
                needs_phone: true
                email      : $google_email
                full_name  : $google_full_name
              }
            }
          }
        
          else {
            // Username must be unique within this feud.
            // Ignores case: usernames are also referral codes, matched without case.
            function.run "feud/username_taken" {
              input = {feud_id: $input.feud_id, username: $username_clean}
            } as $username_taken
          
            precondition ($username_taken == false) {
              error_type = "inputerror"
              error = "That username is already taken in this feud."
            }
          
            // Google already confirmed this inbox, but another alias of it
            // (Gmail dots or a +tag) may be registered by email sign-up.
            function.run "email/canonicalize" {
              input = {email: $google_email}
            } as $canon
          
            db.query feud_player {
              where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.email_canonical == $canon.canonical
              return = {type: "single"}
            } as $alias_player
          
            precondition ($alias_player == null) {
              error_type = "inputerror"
              error = "This email is already registered for this feud."
            }
          
            // A feud limited to certain countries can only be joined from them.
            function.run "geo/viewer_country" as $viewer
          
            function.run "geo/feud_visible" {
              input = {
                allowed_countries: $feud.allowed_countries
                country          : $viewer.country
              }
            } as $geo_check
          
            precondition ($geo_check.visible) {
              error_type = "accessdenied"
              error = "This Feud isn't available in your country."
            }
          
            // Referral code: resolved before the insert so a mistyped code fails
            // the registration with nothing created.
            var $referral_code {
              value = (($input.referrer_code_used|first_notnull:"")|to_text)|trim
            }
          
            var $referrer {
              value = null
            }
          
            conditional {
              if ($referral_code != "") {
                function.run "referral/find_player_by_code" {
                  input = {feud_id: $input.feud_id, code: $referral_code}
                } as $found_referrer
              
                precondition ($found_referrer != null) {
                  error_type = "inputerror"
                  error = "That referral code doesn't match any player in this feud."
                }
              
                var.update $referrer {
                  value = $found_referrer
                }
              }
            }
          
            var $referrer_username {
              value = null
            }
          
            conditional {
              if ($referrer != null) {
                var.update $referrer_username {
                  value = $referrer.username
                }
              }
            }
          
            // Google players never use a password; generate a strong random one
            // to satisfy the schema.
            security.create_password {
              character_count = 32
              require_lowercase = true
              require_uppercase = true
              require_digit = true
              require_symbol = true
              symbol_whitelist = "!@#$%^&*_-+=?"
            } as $generated_password
          
            // Wrap insert + count update in a transaction to prevent concurrent
            // registrations from producing a stale players_count on the feud.
            db.transaction {
              stack {
                db.add feud_player {
                  data = {
                    feud_id           : $input.feud_id
                    full_name         : $google_full_name
                    email             : $google_email
                    email_canonical   : $canon.canonical
                    phone             : $phone_clean
                    username          : $username_clean
                    password          : $generated_password
                    password_hash     : null
                    google_sub        : $google_sub
                    referral_code     : $username_clean
                    referrer_code_used: $referrer_username
                    status            : "registered"
                  }
                } as $new_player
              
                db.query feud_player {
                  where = $db.feud_player.feud_id == $input.feud_id
                  return = {type: "count"}
                } as $registered_player_count
              
                db.edit feud {
                  field_name = "id"
                  field_value = $input.feud_id
                  data = {players_count: $registered_player_count}
                } as $updated_feud
              }
            }
          
            // All feuds are free: immediately create a paid feud_entry
            function.run "feud/join_feud" {
              input = {feud_id: $input.feud_id, feud_player_id: $new_player.id}
            } as $_join_result
          
            // Remember who referred this player; their reward comes with this
            // player's first Boost purchase (referral/player_reward_on_purchase),
            // and every 10th player to join with their code earns them one too
            // (referral/player_reward_on_milestone).
            conditional {
              if ($referrer != null) {
                db.add player_referral {
                  data = {
                    feud_id           : $input.feud_id
                    referrer_player_id: $referrer.id
                    referred_player_id: $new_player.id
                    status            : "pending"
                  }
                } as $_player_referral
              
                // Wrapped so a reward failure can never cost the player a
                // successful registration; a missed milestone is picked up by
                // the next one.
                try_catch {
                  try {
                    function.run "referral/player_reward_on_milestone" {
                      input = {
                        feud_id           : $input.feud_id
                        referrer_player_id: $referrer.id
                      }
                    } as $_milestone_reward
                  }
                
                  catch {
                    // Non-fatal — registration is already committed above.
                  }
                }
              }
            }
          
            var $session_token {
              value = (($new_player.id|to_text) ~ "-" ~ ("now"|to_ms|to_text))|sha256
            }
          
            db.edit feud_player {
              field_name = "id"
              field_value = $new_player.id
              data = {session_token: $session_token}
            } as $__
          
            // Free Boost usage: $5 for a first-time email
            // (balance/free_grant_due). Wrapped so a Boost failure can never
            // cost the player a successful registration.
            try_catch {
              try {
                function.run "balance/free_grant_due" {
                  input = {feud_player_id: $new_player.id}
                } as $_free_usage
              }
            
              catch {
                // Non-fatal — registration is already committed above.
              }
            }
          
            // Send registration confirmation email — wrapped so delivery failure
            // never prevents a successful registration response.
            try_catch {
              try {
                function.run "email/send_player_registration_confirm" {
                  input = {
                    player_name : $google_full_name
                    player_email: $google_email
                    feud_title  : $feud.title
                  }
                } as $_email
              }
            
              catch {
                // Non-fatal — registration is already committed above.
              }
            }
          
            var $resp {
              value = {
                success      : true
                needs_phone  : false
                id           : $new_player.id
                session_token: $session_token
                player       : {
                  id                : $new_player.id
                  feud_id           : $new_player.feud_id
                  full_name         : $new_player.full_name
                  email             : $new_player.email
                  phone             : $new_player.phone
                  username          : $new_player.username
                  score_time_ms     : $new_player.score_time_ms
                  status            : $new_player.status
                  created_at        : $new_player.created_at
                  session_token     : $session_token
                }
              }
            }
          }
        }
      }
    }
  }

  response = $resp
  guid = "g_duBn97NKnS1flfuTbqUGZh8fA"
}