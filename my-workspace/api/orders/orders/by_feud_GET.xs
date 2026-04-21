// Fetch a single feud_order by feud_id for the seller
query "orders/by_feud" verb=GET {
  api_group = "Orders"
  auth = "user"

  input {
    int feud_id filters=min:1
  }

  stack {
    // Load order for this feud
    db.query feud_order {
      where = $db.feud_order.feud_id == $input.feud_id
      return = {type: "single"}
    } as $order
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Order not found for this feud."
    }
  
    // Ensure only the seller can view it
    precondition ($order.seller_user_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the feud creator can view this order."
    }
  
    var $out {
      value = {success: true, data: $order, error: null}
    }
  }

  response = $out
  tags = ["orders"]
  guid = "RbBSOL80uGZkAhQ-UVvuVjh8u_M"
}