// Retrieves referral records associated with a specific user, allowing filtering by whether the user is the referrer or the referred party, and by approval status.
query get_referral verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // ID of the user to retrieve referral information for.
    int user_id
  
    // Optional filter to specify if the user is a 'referrer' or 'referred'.
    enum type? {
      values = ["referrer", "referred"]
    }
  
    // Optional filter to show only approved or unapproved referrals.
    bool approved?
  }

  stack {
    var $base_query_conditions {
      value = []
    }
  
    conditional {
      if ($input.type == "referrer") {
        array.push $base_query_conditions {
          value = ($db.referral.referrer_user_id == $input.user_id)
        }
      }
    
      elseif ($input.type == "referred") {
        array.push $base_query_conditions {
          value = ($db.referral.referred_user_id == $input.user_id)
        }
      }
    
      else {
        array.push $base_query_conditions {
          value = ($db.referral.referrer_user_id == $input.user_id || $db.referral.referred_user_id == $input.user_id)
        }
      }
    }
  
    conditional {
      if ($input.approved != null) {
        array.push $base_query_conditions {
          value = ($db.referral.approved == $input.approved)
        }
      }
    }
  
    db.query referral {
      where = `$base_query_conditions` == true
      return = {type: "list"}
    } as $model
  }

  response = $model
}