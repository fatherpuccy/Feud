// Check username availability
query user_check_username verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    text username filters=trim
  }

  stack {
    // If no username provided, return available=false
    conditional {
      if ($input.username == null || $input.username == "") {
        var $resp {
          value = {available: false}
        }
      }
    
      else {
        db.query user {
          where = $db.user.username == $input.username
          return = {type: "list"}
        } as $matches
      
        var $available {
          value = ($matches|count) == 0
        }
      
        var $resp {
          value = {available: $available}
        }
      }
    }
  }

  response = $resp
}