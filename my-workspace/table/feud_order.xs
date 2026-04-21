table feud_order {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    timestamp updated_at?=now
    int feud_id {
      table = "feud"
    }
  
    int seller_user_id {
      table = "user"
    }
  
    // Winning player (feud_player)
    int winner_feud_player_id {
      table = "feud_player"
    }
  
    text winner_email filters=trim
  
    // Shipping / seller submission
    text carrier? filters=trim
  
    text tracking_number? filters=trim
    timestamp tracking_submitted_at?
  
    // Confirmation & token
    text confirm_token filters=trim
  
    timestamp confirm_token_expires_at
    timestamp confirmed_at?
    text confirmed_full_name? filters=trim
    text confirmation_ip? filters=trim
  
    // Dispute
    timestamp dispute_opened_at?
  
    text dispute_reason? filters=trim
    text dispute_message? filters=trim
  
    // Email automation scheduling fields
    timestamp expected_delivery_at?
  
    timestamp first_email_at?
    int emails_sent_count? filters=min:0
    timestamp last_email_sent_at?
  
    // Status tracking
    enum status {
      values = [
        "awaiting_tracking"
        "awaiting_confirmation"
        "disputed"
        "released"
      ]
    
    }
  
    enum payout_status {
      values = ["held", "released"]
    }
  
    // Provider-level payment tracking
    text provider_order_id? filters=trim
  
    text provider_transaction_id? filters=trim
    text provider_status_code? filters=trim
    text provider_status_text? filters=trim
    json provider_payload_raw?
    int payment_id? {
      table = "feud_payment"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [{name: "confirm_token", op: "asc"}]
    }
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree"
      field: [{name: "winner_feud_player_id", op: "asc"}]
    }
    {type: "btree", field: [{name: "seller_user_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]

  guid = "rqzLib1MkVG4ev2Wr9EIb_V0JKw"
}