function "admin/create_admin" {
  input {
    text email filters=trim|lower
  }

  stack {
    db.get feud_admin {
      field_name = "email"
      field_value = $input.email
    } as $existing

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

    var $admin_password_salt {
      value = $env.ADMIN_PASSWORD_SALT|first_notnull:($env.RESET_TOKEN_SALT|first_notnull:"admin-default-salt")
    }

    var $password_hash {
      value = (($generated_password|trim) ~ ":" ~ $admin_password_salt)|sha256
    }

    db.add feud_admin {
      data = {
        email        : $input.email
        password_hash: $password_hash
        created_at   : "now"|to_timestamp
      }
    } as $admin
  }

  response = {
    ok: true
    admin: {
      id: $admin.id
      email: $admin.email
      temp_password: $generated_password
    }
  }
}
