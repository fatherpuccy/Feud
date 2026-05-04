table restaurant {
  auth = true

  schema {
    int id
    timestamp created_at?=now
    text name filters=trim
    email email filters=trim|lower
    password? password filters=min:8|minAlpha:1|minDigit:1
    text phone? filters=trim
    text cuisine_type? filters=trim
    text description? filters=trim
    text stripe_account_id? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "SQfhle5u424iIqmeejVR_uC-QO0"
}