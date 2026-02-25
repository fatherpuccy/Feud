function "admin/create_admin" {
  input {
    text email filters=trim|lower
  }

  stack {
    db.get feud_admin {
      field_name = "email"
      field_value = $input.email
    } as $existing
  
    // ✅ If an admin exists -> block
    precondition ($existing == null) {
      error_type = "inputerror"
      error = "Admin email already exists."
    }
  
    security.create_password {
      character_count = 24
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = true
      symbol_whitelist = "!@#$%^&*_-+=?"
    } as $generated_password
  
    // ✅ 16-char IV per admin (store it)
    security.create_password {
      character_count = 16
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
      symbol_whitelist = ""
    } as $iv_16
  
    security.encrypt {
      data = $generated_password
      algorithm = "aes-256-cbc"
      key = $env.ADMIN_ENC_KEY
      iv = $iv_16
    } as $cipher_bytes
  
    var $cipher_b64 {
      value = $cipher_bytes|base64_encode
    }
  
    db.add feud_admin {
      data = {
        email        : $input.email
        password_hash: $cipher_b64
        password_iv  : $iv_16
        created_at   : "now"|to_timestamp
      }
    } as $admin
  }

  response = {
    ok   : true
    admin: ```
      {
        id: $admin.id,
        email: $admin.email,
        temp_password: $generated_password
      }
      ```
  }
}