// Admin login (feud_admin auth)
query "admin/auth/login" verb=POST {
  api_group = "Admin Moderation"

  input {
    email email filters=trim|lower
    text password
  }

  stack {
    // 1) Find admin
    db.get feud_admin {
      field_name = "email"
      field_value = $input.email
    } as $admin
  
    // If admin not found -> invalid
    precondition ($admin != null) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    // 2) Decode base64 -> bytes
    var $cipher_bytes {
      value = $admin.password_hash|base64_decode
    }
  
    // 3) Decrypt bytes -> plaintext password
    security.decrypt {
      data = $cipher_bytes
      algorithm = "aes-256-cbc"
      key = $env.ADMIN_ENC_KEY
      iv = $admin.password_iv
    } as $stored_password
  
    // 4) Compare
    precondition ($stored_password == $input.password) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    // 5) Update last login
    db.edit feud_admin {
      field_name = "id"
      field_value = $admin.id
      data = {last_login_at: "now"|to_timestamp}
    } as $admin_updated
  
    // 6) Issue token
    security.create_auth_token {
      table = "feud_admin"
      extras = {}
      expiration = 86400
      id = $admin.id
    } as $auth_token
  }

  response = {
    success: true
    data   : { authToken: $auth_token }
    error  : null
  }
}