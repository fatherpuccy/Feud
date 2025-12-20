// Query all referral records
query referral verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query referral {
      return = {type: "list"}
    } as $referral
  }

  response = $referral
}