// The paid-money part of one boost use, split per top-up lot it drew from.
// The hourly earnings job turns each row into the host's (and host referrer's)
// boost_earning rows, purchase_kind "use", purchase_id = this row's id.
// Spends paid with free credit have no rows here: they earn no one anything.
table boost_balance_spend {
  auth = false

  schema {
    int id
    timestamp created_at?=now

    int txn_id {
      table = "boost_balance_txn"
    }

    int topup_id {
      table = "boost_balance_topup"
    }

    // The feud the boost was used in: its host is the one who earns.
    int feud_id {
      table = "feud"
    }

    int activation_id?
    int amount_cents filters=min:1

    // Set by the earnings job once this slice has been turned into earnings
    // (or found to earn nothing, e.g. its top-up was refunded).
    bool earning_done?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "topup_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "txn_id", op: "asc"}]}
  ]
  guid = "lNjBeVjUATIxyk2NrzhRVlgAFmE"
}
