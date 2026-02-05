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
  
    security.check_password {
      text_password = $input.password
      hash_password = $admin.password_hash
    } as $pass_ok
  
    precondition ($pass_ok) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    db.edit feud_admin {
      field_name = "id"
      field_value = $admin.id
      data = {last_login_at: "now"}
    } as $admin_updated
  
    security.create_auth_token {
      table = "feud_admin"
      extras = {}
      expiration = 86400
      id = $admin.id
    } as $auth_token
  
    var $out {
      value = {
        success: true
        data   : {authToken: $auth_token}
        error  : null
      }
    }
  }

  response = $out
}