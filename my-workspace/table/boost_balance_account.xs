// One prepaid Boost balance, shared by every feud_player row with the same
// canonical email (see docs/boost_balance_spec.md). Amounts are USD cents.
//
// paid_cents  — money from top-ups. Spending it earns the host their share.
// credit_cents — free credit (referral rewards). Spending it earns no one.
//
// seq is the number of the last boost_balance_txn written for this account.
// Every change to the two balances writes the next txn with seq + 1, and
// (account_id, seq) is unique there, so two changes racing on the same account
// can't both land: the loser's transaction fails and rolls back whole.
table boost_balance_account {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    timestamp updated_at?

    // email/canonicalize output; the key that joins players across feuds.
    text email_canonical filters=trim|lower|min:3

    int paid_cents?=0 filters=min:0
    int credit_cents?=0 filters=min:0
    int seq?=0 filters=min:0

    // Set while a top-up is disputed (chargeback). A frozen balance can't be
    // spent or topped up.
    bool frozen?
    text frozen_reason?
    timestamp frozen_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [{name: "email_canonical", op: "asc"}]
    }
  ]
  guid = "uVzH-R7WeixXNhcXGGibWw8f5nQ"
}
