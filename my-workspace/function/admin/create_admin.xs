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
  
    db.add feud_admin {
      data = {
        email     : $input.email
        password  : $generated_password
        created_at: "now"|to_timestamp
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

  guid = "0gsqYfIqc4Z20Wcl6NlCGLBKtrY"
}