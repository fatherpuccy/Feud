// Return the host's referral code, generating and saving one on first use.
// Existing accounts predate referral codes, so they get theirs lazily here.
function "user/ensure_referral_code" {
  input {
    int user_id
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $input.user_id
      output = ["id", "referral_code"]
    } as $user

    precondition ($user != null) {
      error_type = "notfound"
      error = "User not found."
    }

    var $existing_code {
      value = $user.referral_code|first_notempty:""
    }

    conditional {
      if ($existing_code != "") {
        return {
          value = $existing_code
        }
      }
    }

    // Derived from the user id so it is stable and hard to guess
    var $hash {
      value = ("feud-host-referral-" ~ ($user.id|to_text))|sha256|to_upper
    }

    var $code {
      value = $hash|substr:0:8
    }

    db.query user {
      where = $db.user.referral_code == $code
      return = {type: "single"}
    } as $taken

    // Collision fallback: a longer slice of the same hash
    conditional {
      if ($taken != null) {
        var.update $code {
          value = $hash|substr:0:12
        }
      }
    }

    db.edit user {
      field_name = "id"
      field_value = $user.id
      data = {referral_code: $code}
    } as $edited
  }

  response = $code
  guid = "A6JX3YSM7-Lslke8tZ3uOpEWgIw"
}
