// Ensure the current auth user is the seller on the order
function require_seller_auth {
  input {
    int seller_user_id
  }

  stack {
    precondition ($input.seller_user_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the seller can perform this action."
    }
  }

  response = true
  guid = "PhftHCZ2xEFRDrWStsx2PQLoVGk"
}