table feud_admin {
  auth = true

  schema {
    int id
    timestamp created_at?=now
    email email filters=trim|lower
    password password? filters=min:8|minAlpha:1|minDigit:1
    text password_hash? filters=trim
    timestamp last_login_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree|unique", field: [{name: "email", op: "asc"}]}
  ]

  guid = "ZNeLJdrLGFa2Upb81H4nNwa3nTE"
}