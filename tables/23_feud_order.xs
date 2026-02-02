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
  
    enum dispute_nature? {
      values = [
        "not_arrived_after_eta"
        "arrived_damaged"
        "arrived_different_from_pictures"
        "other"
      ]
    }
    text dispute_reason? filters=trim
    text dispute_message? filters=trim
    image dispute_item_picture?
  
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
  
    // Link to payment
    text stripe_payment_intent_id? filters=trim
  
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
}
