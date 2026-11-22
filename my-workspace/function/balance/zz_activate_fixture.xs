// Test fixture for the activate endpoint (admin use, `xano function run`).
// mode "setup": a throwaway player in feud_id with 1 free `wallet_key` boost
// and a balance of paid_cents, linked to it. Returns its id and session token.
// mode "teardown": deletes that player and every row the test created.
function "balance/zz_activate_fixture" {
  input {
    text mode filters=trim
    int feud_id?
    int player_id?
    text wallet_key? filters=trim
    int paid_cents?
  }

  stack {
    var $out {
      value = {}
    }

    conditional {
      if ($input.mode == "setup") {
        var $stamp {
          value = "now"|to_ms
        }

        var $token {
          value = ("zz-selftest-" ~ ($stamp|to_text))|sha256
        }

        db.add feud_player {
          data = {
            feud_id        : $input.feud_id
            username       : "zz-selftest-" ~ ($stamp|to_text)
            email          : "zz-selftest-" ~ ($stamp|to_text) ~ "@feud-test.invalid"
            email_canonical: "zz-selftest-" ~ ($stamp|to_text) ~ "@feud-test.invalid"
            status         : "registered"
            session_token  : $token
          }
        } as $player

        db.add feud_boost_wallet {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $player.id
            boost_key     : $input.wallet_key
            balance       : 1
            updated_at    : "now"|to_timestamp
          }
        } as $_wallet

        function.run "balance/ensure_account" {
          input = {
            email_canonical: $player.email_canonical
            feud_player_id : $player.id
            linked_via     : "created"
          }
        } as $acct

        db.add boost_balance_topup {
          data = {
            account_id         : $acct.account_id
            feud_id            : $input.feud_id
            feud_player_id     : $player.id
            amount_cents       : $input.paid_cents
            status             : "paid"
            provider_session_id: "zz_selftest_" ~ ($stamp|to_text)
            remaining_cents    : $input.paid_cents
          }
        } as $lot

        function.run "balance/apply" {
          input = {
            account_id: $acct.account_id
            idem_key  : "zz_selftest_topup:" ~ ($lot.id|to_text)
            kind      : "topup"
            paid_delta: $input.paid_cents
            topup_id  : $lot.id
          }
        } as $_funded

        var.update $out {
          value = {player_id: $player.id, token: $token, account_id: $acct.account_id}
        }
      }

      elseif ($input.mode == "find") {
        db.query feud_player {
          where = $db.feud_player.feud_id == $input.feud_id
          return = {type: "list"}
        } as $feud_players

        var $found {
          value = []
        }

        foreach ($feud_players) {
          each as $fp {
            var $fp_name {
              value = ($fp.username|first_notnull:"")|to_text
            }

            conditional {
              if ($fp_name|starts_with:"zz-selftest-") {
                array.push $found {
                  value = $fp.id
                }
              }
            }
          }
        }

        var.update $out {
          value = {test_player_ids: $found}
        }
      }

      elseif ($input.mode == "teardown") {
        db.query boost_balance_link {
          where = $db.boost_balance_link.feud_player_id == $input.player_id
          return = {type: "single"}
        } as $link

        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_player_id == $input.player_id
          return = {type: "list"}
        } as $acts

        db.query feud_boost_ledger {
          where = $db.feud_boost_ledger.feud_player_id == $input.player_id
          return = {type: "list"}
        } as $ledger

        foreach ($ledger) {
          each as $l {
            db.del feud_boost_ledger {
              field_name = "id"
              field_value = $l.id
            }
          }
        }

        conditional {
          if ($link != null) {
            db.query boost_balance_topup {
              where = $db.boost_balance_topup.account_id == $link.account_id
              return = {type: "list"}
            } as $lots

            foreach ($lots) {
              each as $lot {
                db.query boost_balance_spend {
                  where = $db.boost_balance_spend.topup_id == $lot.id
                  return = {type: "list"}
                } as $slices

                foreach ($slices) {
                  each as $s {
                    db.del boost_balance_spend {
                      field_name = "id"
                      field_value = $s.id
                    }
                  }
                }
              }
            }

            db.query boost_balance_txn {
              where = $db.boost_balance_txn.account_id == $link.account_id
              return = {type: "list"}
            } as $txns

            foreach ($txns) {
              each as $t {
                db.del boost_balance_txn {
                  field_name = "id"
                  field_value = $t.id
                }
              }
            }

            foreach ($lots) {
              each as $lot2 {
                db.del boost_balance_topup {
                  field_name = "id"
                  field_value = $lot2.id
                }
              }
            }

            db.del boost_balance_link {
              field_name = "id"
              field_value = $link.id
            }

            db.del boost_balance_account {
              field_name = "id"
              field_value = $link.account_id
            }
          }
        }

        foreach ($acts) {
          each as $a {
            db.del feud_boost_activation {
              field_name = "id"
              field_value = $a.id
            }
          }
        }

        db.query feud_boost_wallet {
          where = $db.feud_boost_wallet.feud_player_id == $input.player_id
          return = {type: "list"}
        } as $wallets

        foreach ($wallets) {
          each as $w {
            db.del feud_boost_wallet {
              field_name = "id"
              field_value = $w.id
            }
          }
        }

        db.del feud_player {
          field_name = "id"
          field_value = $input.player_id
        }

        var.update $out {
          value = {deleted_player: $input.player_id, activations: $acts|count}
        }
      }
    }
  }

  response = $out
  guid = "kxIDxB3Ful2s-BQol3SBhfBvwAA"
}
