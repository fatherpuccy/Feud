// Register a player for a feud and store a hashed password
query "feud/{feud_id}/register_player" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text full_name filters=min:1
    text email filters=min:1
    text address filters=min:1
    text phone filters=min:1
    text username filters=trim|min:1
    text password filters=min:1
    text referral_code?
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
  
    // Compute deterministic SHA-256 hash for provided password (if any)
    var $password_hash {
      value = ($input.password|first_notnull:"")|sha256
    }
  
    // Create the player record
    db.add feud_player {
      data = {
        feud_id           : $input.feud_id
        full_name         : $input.full_name
        email             : $input.email
        address           : $input.address
        phone             : $input.phone
        username          : $input.username
        password_hash     : $password_hash
        referral_code     : $input.referral_code
        referrer_code_used: null
        status            : "registered"
      }
    } as $player
  }

  response = $player
}