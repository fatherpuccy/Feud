// Subscribe an email to the waitlist for user sign-up notifications
query "utils/waitlist" verb=POST {
  api_group = "Utils"

  input {
    email email filters=trim|lower
  }

  stack {
    // Check if already subscribed
    db.query waitlist {
      where = $db.waitlist.email == $input.email
      return = {type: "single"}
    } as $existing
  
    conditional {
      if ($existing != null) {
        var $result {
          value = {message: "You're already on the waitlist!"}
        }
      }
    
      else {
        db.add waitlist {
          data = {created_at: "now", email: $input.email}
        } as $entry
      
        var $result {
          value = {message: "You've been added to the waitlist!"}
        }
      }
    }
  }

  response = $result
  guid = "-0ToCftv5CY4gQ8yHuoGduYYMQ8"
}