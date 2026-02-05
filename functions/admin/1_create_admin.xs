function "admin/create_admin" {
  input {
    text email filters=trim|lower
  }

  stack {
    // Check if admin already exists
    db.get feud_admin {
      field_name = "email"
      field_value = $input.email
    } as $existing

    precondition ($existing != null) {
      error_type = "inputerror"
      error = "Admin email already exists."
    }

    // 🔐 Generate strong random password
    security.create_password {
      character_count = 24
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = true
      symbol_whitelist = "!@#$%^&*_-+=?"
    } as $generated_password

    // 🔒 Encrypt password (CORRECT syntax)
    security.encrypt {
      data = $generated_password
      algorithm = "aes-256-cbc"
      key = $env.ADMIN_ENC_KEY
      iv  = $env.ADMIN_ENC_IV
    } as $password_enc

    // Save admin
    db.add feud_admin {
      data = {
        email: $input.email,
        password_hash: $password_enc,
        created_at: "now"|to_timestamp
      }
    } as $admin
  }

  response = {
    ok: true,
    admin: {
      id: $admin.id,
      email: $admin.email,
      temp_password: $generated_password
    }
  }
}
