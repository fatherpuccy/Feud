// Load an order by id or token, error if missing
function require_order_exists {
  input {
    int order_id?
    text token?
  }

  stack {
    // Must provide at least one identifier (single-line expression to satisfy parser)
    precondition (($input.token != null && $input.token != "") || $input.order_id != null) {
      error_type = "badrequest"
      error = "Provide either token or order_id."
    }
  
    // Token takes precedence
    conditional {
      if ($input.token != null && $input.token != "") {
        db.query feud_order {
          where = $db.feud_order.confirm_token == $input.token
          return = {type: "single"}
        } as $order
      }
    
      else {
        db.get feud_order {
          field_name = "id"
          field_value = $input.order_id
        } as $order
      }
    }
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Order not found."
    }
  }

  response = $order
  guid = "buxDqb4mr5vlX3amBfLobC8DpNg"
}