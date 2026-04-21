// Create a new retry grant (referral) record
query retry_grants verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    dblink {
      table = "referral"
    }
  }

  stack {
    db.add referral {
      data = {created_at: "now"}
    } as $retry_grant
  }

  response = $retry_grant
  guid = "_PA3BNPEXYUtoBkfhikzPNi27js"
}