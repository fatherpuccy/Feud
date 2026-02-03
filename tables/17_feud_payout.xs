table feud_payout {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int seller_user_id {
      table = "user"
    }
  
    decimal total_collected_usd filters=min:0
    decimal platform_fee_usd filters=min:0
    decimal seller_amount_usd filters=min:0
    enum status {
      values = ["pending", "released", "failed"]
    }
  
    text provider?="stripe_connect" filters=trim
    text provider_ref? filters=trim
    decimal total_collected? filters=min:0
    decimal platform_fee? filters=min:0
    decimal seller_amount? filters=min:0
    text currency?=usd filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "seller_user_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]
}