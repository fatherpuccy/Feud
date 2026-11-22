// Self-test for balance/apply and balance/spend on a throwaway account.
// Creates its own rows and deletes them all at the end. Admin use only, via
// `xano function run balance/zz_selftest`.
function "balance/zz_selftest" {
  input {
    int feud_id
  }

  stack {
    var $stamp {
      value = "now"|to_ms
    }

    var $results {
      value = {}
    }

    db.add boost_balance_account {
      data = {
        email_canonical: "selftest-" ~ ($stamp|to_text) ~ "@feud-test.invalid"
        paid_cents     : 0
        credit_cents   : 0
        seq            : 0
      }
    } as $acct

    db.add boost_balance_topup {
      data = {
        account_id         : $acct.id
        amount_cents       : 1000
        status             : "paid"
        provider_session_id: "selftest_" ~ ($stamp|to_text)
        remaining_cents    : 1000
      }
    } as $lot

    // 1. paid money in
    function.run "balance/apply" {
      input = {
        account_id: $acct.id
        idem_key  : "selftest:" ~ ($stamp|to_text) ~ ":topup"
        kind      : "topup"
        paid_delta: 1000
        topup_id  : $lot.id
      }
    } as $r1

    var.update $results {
      value = $results|set:"1_topup_paid_after":$r1.paid_after
    }

    // 2. free credit in
    function.run "balance/apply" {
      input = {
        account_id  : $acct.id
        idem_key    : "selftest:" ~ ($stamp|to_text) ~ ":credit"
        kind        : "referral_credit"
        credit_delta: 60
      }
    } as $r2

    var.update $results {
      value = $results|set:"2_credit_after":$r2.credit_after
    }

    // 3. same event again is ignored
    function.run "balance/apply" {
      input = {
        account_id  : $acct.id
        idem_key    : "selftest:" ~ ($stamp|to_text) ~ ":credit"
        kind        : "referral_credit"
        credit_delta: 60
      }
    } as $r3

    var.update $results {
      value = $results|set:"3_duplicate_applied":$r3.applied
    }

    // 4. a 95c use: 60c credit first, then 35c paid from the lot
    var $fake_activation {
      value = 900000000 + ($stamp % 1000000)
    }

    function.run "balance/spend" {
      input = {
        account_id    : $acct.id
        price_cents   : 95
        feud_id       : $input.feud_id
        feud_player_id: 0
        boost_key     : "selftest"
        activation_id : $fake_activation
      }
    } as $r4

    db.get boost_balance_topup {
      field_name = "id"
      field_value = $lot.id
    } as $lot_after

    db.query boost_balance_spend {
      where = $db.boost_balance_spend.topup_id == $lot.id
      return = {type: "list"}
    } as $slices

    var.update $results {
      value = $results
        |set:"4_credit_part":$r4.credit_part
        |set:"4_paid_part":$r4.paid_part
        |set:"4_paid_after":$r4.paid_after
        |set:"4_credit_after":$r4.credit_after
        |set:"4_lot_remaining":$lot_after.remaining_cents
        |set:"4_slices":($slices|count)
    }

    // 5. overspend is refused
    var $overspend_error {
      value = "none"
    }

    try_catch {
      try {
        function.run "balance/spend" {
          input = {
            account_id    : $acct.id
            price_cents   : 5000
            feud_id       : $input.feud_id
            feud_player_id: 0
            boost_key     : "selftest"
            activation_id : $fake_activation + 1
          }
        } as $_r5
      }

      catch {
        var.update $overspend_error {
          value = $error.message
        }
      }
    }

    var.update $results {
      value = $results|set:"5_overspend_error":$overspend_error
    }

    // 6. a frozen balance can't be spent
    db.edit boost_balance_account {
      field_name = "id"
      field_value = $acct.id
      data = {frozen: true}
    } as $_frozen

    var $frozen_error {
      value = "none"
    }

    try_catch {
      try {
        function.run "balance/spend" {
          input = {
            account_id    : $acct.id
            price_cents   : 55
            feud_id       : $input.feud_id
            feud_player_id: 0
            boost_key     : "selftest"
            activation_id : $fake_activation + 2
          }
        } as $_r6
      }

      catch {
        var.update $frozen_error {
          value = $error.message
        }
      }
    }

    db.edit boost_balance_account {
      field_name = "id"
      field_value = $acct.id
      data = {frozen: false}
    } as $_unfrozen

    var.update $results {
      value = $results|set:"6_frozen_error":$frozen_error
    }

    // 7. a failure later in the same transaction rolls the spend back
    var $rollback_error {
      value = "none"
    }

    try_catch {
      try {
        db.transaction {
          stack {
            function.run "balance/spend" {
              input = {
                account_id    : $acct.id
                price_cents   : 55
                feud_id       : $input.feud_id
                feud_player_id: 0
                boost_key     : "selftest"
                activation_id : $fake_activation + 3
              }
            } as $_r7

            precondition (false) {
              error_type = "inputerror"
              error = "forced failure after spend"
            }
          }
        }
      }

      catch {
        var.update $rollback_error {
          value = $error.message
        }
      }
    }

    db.get boost_balance_account {
      field_name = "id"
      field_value = $acct.id
    } as $after_rollback

    var $rolled_activation {
      value = $fake_activation + 3
    }

    var $rolled_key {
      value = "spend:" ~ ($rolled_activation|to_text)
    }

    db.query boost_balance_txn {
      where = $db.boost_balance_txn.idem_key == $rolled_key
      return = {type: "count"}
    } as $rolled_txns

    var.update $results {
      value = $results
        |set:"7_error":$rollback_error
        |set:"7_paid_after_rollback":$after_rollback.paid_cents
        |set:"7_txn_rows_left":$rolled_txns
    }

    // 8. race: another writer took the next seq first, so this write must fail
    db.add boost_balance_txn {
      data = {
        account_id  : $acct.id
        seq         : ($after_rollback.seq|first_notnull:0) + 1
        idem_key    : "selftest:" ~ ($stamp|to_text) ~ ":racer"
        kind        : "admin_adjust"
        paid_delta  : 0
        credit_delta: 0
        paid_after  : $after_rollback.paid_cents
        credit_after: $after_rollback.credit_cents
      }
    } as $_racer

    var $race_error {
      value = "none"
    }

    try_catch {
      try {
        function.run "balance/apply" {
          input = {
            account_id  : $acct.id
            idem_key    : "selftest:" ~ ($stamp|to_text) ~ ":loser"
            kind        : "admin_adjust"
            credit_delta: 1
          }
        } as $_r8
      }

      catch {
        var.update $race_error {
          value = $error.message
        }
      }
    }

    db.get boost_balance_account {
      field_name = "id"
      field_value = $acct.id
    } as $after_race

    var.update $results {
      value = $results
        |set:"8_race_error":$race_error
        |set:"8_credit_after_race":$after_race.credit_cents
    }

    // Clean up everything this test created.
    db.query boost_balance_spend {
      where = $db.boost_balance_spend.topup_id == $lot.id
      return = {type: "list"}
    } as $all_slices

    foreach ($all_slices) {
      each as $s {
        db.del boost_balance_spend {
          field_name = "id"
          field_value = $s.id
        }
      }
    }

    db.query boost_balance_txn {
      where = $db.boost_balance_txn.account_id == $acct.id
      return = {type: "list"}
    } as $all_txns

    foreach ($all_txns) {
      each as $t {
        db.del boost_balance_txn {
          field_name = "id"
          field_value = $t.id
        }
      }
    }

    db.del boost_balance_topup {
      field_name = "id"
      field_value = $lot.id
    }

    db.del boost_balance_account {
      field_name = "id"
      field_value = $acct.id
    }
  }

  response = $results
  guid = "Tccyj3IHib3-SM6xCg7hxrDaKh8"
}
