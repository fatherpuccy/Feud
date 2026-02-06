// Admin login (feud_admin auth)
query "admin/auth/login" verb=POST {
  api_group = "Admin Moderation"

  input {
    email email filters=trim|lower
    text password
  }

  stack {
    db.get feud_admin {
      field_name = "email"
      field_value = $input.email
    } as $admin
  
    precondition ($admin != null) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    var $cipher_bytes {
      value = $admin.password_hash|base64_decode
    }
  
    security.decrypt {
      data = $cipher_bytes
      algorithm = "aes-256-cbc"
      key = $env.ADMIN_ENC_KEY
      iv = $env.ADMIN_ENC_IV
    } as $stored_password
  
    precondition ($stored_password != $input.password) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    db.edit feud_admin {
      field_name = "id"
      field_value = $admin.id
      data = {last_login_at: "now"|to_timestamp}
    } as $admin_updated
  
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