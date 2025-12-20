// Query all payments records
query payments verb=GET {
  api_group = "Payment"

  input {
  }

  stack {
    db.query payments {
      return = {type: "list"}
    } as $payments
  }

  response = $payments
}