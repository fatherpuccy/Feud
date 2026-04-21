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
  
    var $stored_password {
      value = ($admin.password|first_notnull:"")|trim
    }
  
    var $stored_password_hash {
      value = ($admin.password_hash|first_notnull:"")|trim
    }
  
    var $valid {
      value = false
    }
  
    // Preferred password-field check.
    conditional {
      if ($stored_password != "") {
        security.check_password {
          text_password = $input.password
          hash_password = $stored_password
        } as $pass_ok
      
        conditional {
          if ($pass_ok) {
            var.update $valid {
              value = true
            }
          }
        }
      }
    }
  
    // One-time migration path for legacy salted SHA-256 hashes.
    conditional {
      if ($valid == false && $stored_password == "" && $stored_password_hash != "") {
        var $admin_password_salt {
          value = ($env.ADMIN_PASSWORD_SALT|first_notnull:"")|trim
        }
      
        precondition ($admin_password_salt != "") {
          error_type = "inputerror"
          error = "Admin password salt is not configured."
        }
      
        var $input_password_hash {
          value = (($input.password|trim) ~ ":" ~ $admin_password_salt)|sha256
        }
      
        conditional {
          if ($stored_password_hash == $input_password_hash) {
            var.update $valid {
              value = true
            }
          
            db.edit feud_admin {
              field_name = "id"
              field_value = $admin.id
              data = {password: $input.password, password_hash: null}
            } as $admin_migrated_legacy_sha
          }
        }
      }
    }
  
    precondition ($valid) {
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

  guid = "tqLhPuVQgUcwak2ohbLDuxunhjU"
}