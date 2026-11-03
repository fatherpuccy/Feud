// One row per free-boost renewal actually carried out. feud/boost_grant_renewal
// inserts it before touching the wallet, keyed on the ledger row whose 72-hour
// clock made the renewal due. The unique index lets only one caller through:
// the balance panel and the cron sweep can run the renewal at the same moment,
// and before this table both would read the same empty wallet and both add 2
// (seen live on 2026-11-03: 2 renewals 16 ms apart, balance 0 -> 2 -> 4).
table boost_renewal_claim {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_player_id {
      table = "feud_player"
    }
  
    text boost_key filters=trim|min:1
  
    // The welcome_grant / free_renewal / loadout_pick ledger row this renewal
    // was due from.
    int clock_ledger_id
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [
        {name: "feud_player_id", op: "asc"}
        {name: "boost_key", op: "asc"}
        {name: "clock_ledger_id", op: "asc"}
      ]
    }
  ]

  guid = "ve4WnZJnbTlI_KdpzKWE_ixkCjM"
}