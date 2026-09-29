// One weekly Stripe transfer to a host's or referrer's connected account.
// amount_cents is already net of any clawbacks from refunds after payout.
table host_payout {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int recipient_user_id {
      table = "user"
    }

    text destination_account_id filters=trim
    int amount_cents
    text currency filters=trim|lower

    enum status {
      values = ["pending", "paid", "failed"]
    }

    // Stripe transfer id, set once the transfer succeeds
    text provider_transfer_id? filters=trim

    // Sent to Stripe so a retried run can never pay the same batch twice
    text idempotency_key filters=trim

    text error? filters=trim
    timestamp paid_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "recipient_user_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree|unique", field: [{name: "idempotency_key", op: "asc"}]}
  ]
  guid = "9wcp5ny09XcDbTW0D-xWUnPxzYM"
}
