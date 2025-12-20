// Add payments record
query payments verb=POST {
  api_group = "Payment"

  input {
    dblink {
      table = "payments"
    }
  }

  stack {
    db.add payments {
      data = {created_at: "now"}
    } as $payments
  }

  response = $payments
}