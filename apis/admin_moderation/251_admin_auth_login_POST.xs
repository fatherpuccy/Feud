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
  
    var $admin_password_salt {
      value = $env.ADMIN_PASSWORD_SALT
        |first_notnull:($env.RESET_TOKEN_SALT
          |first_notnull:"admin-default-salt"
        )
    }
  
    var $stored_password_hash {
      value = ($admin.password_hash|first_notnull:"")|trim
    }
  
    var $input_password_hash {
      value = (($input.password|trim) ~ ":" ~ $admin_password_salt)|sha256
    }
  
    var $valid {
      value = false
    }
  
    // Preferred salted hash check.
    conditional {
      if ($stored_password_hash == $input_password_hash) {
        var.update $valid {
          value = true
        }
      }
    }
  
    // Backward compatibility for legacy unsalted SHA-256 values.
    conditional {
      if ($valid == false && $stored_password_hash == (($input.password|trim)|sha256)) {
        var.update $valid {
          value = true
        }
      
        db.edit feud_admin {
          field_name = "id"
          field_value = $admin.id
          data = {password_hash: $input_password_hash}
        } as $admin_migrated_legacy_sha
      }
    }
  
    // Last fallback for reversible encrypted legacy rows.
    conditional {
      if ($valid == false && ($stored_password_hash|strlen) != 64) {
        var $cipher_bytes {
          value = $stored_password_hash|base64_decode
        }
      
        security.decrypt {
          data = $cipher_bytes
          algorithm = "aes-256-cbc"
          key = $env.ADMIN_ENC_KEY
          iv = $env.ADMIN_ENC_IV
        } as $legacy_password
      
        conditional {
          if ($legacy_password == $input.password) {
            var.update $valid {
              value = true
            }
          
            db.edit feud_admin {
              field_name = "id"
              field_value = $admin.id
              data = {password_hash: $input_password_hash}
            } as $admin_migrated_legacy_enc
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
}