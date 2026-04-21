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
  
    enum status {
      values = ["pending", "released", "failed"]
    }
  
    text provider?=centrobill filters=trim
    text provider_ref? filters=trim
    text provider_order_id? filters=trim
    text provider_transaction_id? filters=trim
    text provider_status_code? filters=trim
    text provider_status_text? filters=trim
    json provider_payload_raw?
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

  guid = "d2tXmUlPrAOVtxeVU2YVgvuJQ3s"
}