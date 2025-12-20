// Add referral record
query referral verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = "referral"
    }
  }

  stack {
    db.add referral {
      data = {created_at: "now"}
    } as $referral
  }

  response = $referral
}