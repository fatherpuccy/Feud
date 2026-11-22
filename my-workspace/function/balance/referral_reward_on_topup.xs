// First-top-up referral reward (docs/boost_balance_spec.md 3.8): when a
// player who joined with a referral code makes their first purchase and it's
// a top-up, their referrer gets 50% of it as free credit.
//
// "First purchase" is the existing player_referral latch: a referral that
// already paid out on an older combo or pass purchase is no longer pending,
// so it pays nothing here.
//
// Self-referral guard: no reward when the top-up was paid with a card the
// referrer's balance has also been topped up with, or when both players share
// one balance. The referral is closed as "no_pass" (nothing given) and
// trigger_purchase_kind says why.
function "balance/referral_reward_on_topup" {
  input {
    int topup_id
  }

  stack {
    db.get boost_balance_topup {
      field_name = "id"
      field_value = $input.topup_id
    } as $topup

    conditional {
      if ($topup == null || $topup.status != "paid") {
        return {
          value = {rewarded: false, reason: "top-up not paid"}
        }
      }
    }

    db.query player_referral {
      where = $db.player_referral.referred_player_id == $topup.feud_player_id && $db.player_referral.status == "pending"
      return = {type: "single"}
    } as $referral

    conditional {
      if ($referral == null) {
        return {
          value = {rewarded: false, reason: "no pending referral"}
        }
      }
    }

    function.run "balance/player_account" {
      input = {feud_player_id: $referral.referrer_player_id}
    } as $referrer_balance

    var $blocked_reason {
      value = ""
    }

    conditional {
      if ($referrer_balance.status == "no_email") {
        var.update $blocked_reason {
          value = "topup_referrer_no_email"
        }
      }

      elseif ($referrer_balance.account_id > 0 && $referrer_balance.account_id == $topup.account_id) {
        var.update $blocked_reason {
          value = "topup_same_balance"
        }
      }
    }

    var $fingerprint {
      value = ($topup.card_fingerprint|first_notnull:"")|to_text
    }

    conditional {
      if ($blocked_reason == "" && $fingerprint != "" && $referrer_balance.account_id > 0) {
        db.query boost_balance_topup {
          where = $db.boost_balance_topup.account_id == $referrer_balance.account_id && $db.boost_balance_topup.card_fingerprint == $fingerprint
          return = {type: "count"}
        } as $same_card

        conditional {
          if ($same_card > 0) {
            var.update $blocked_reason {
              value = "topup_same_card"
            }
          }
        }
      }
    }

    conditional {
      if ($blocked_reason != "") {
        db.edit player_referral {
          field_name = "id"
          field_value = $referral.id
          data = {
            status               : "no_pass"
            rewarded_at          : "now"|to_timestamp
            trigger_purchase_kind: $blocked_reason
            trigger_purchase_id  : $topup.id
          }
        } as $_closed

        return {
          value = {rewarded: false, reason: $blocked_reason}
        }
      }
    }

    var $reward_cents {
      value = ($topup.amount_cents * 50 / 100)|floor
    }

    var $account_id {
      value = $referrer_balance.account_id
    }

    // A referrer with no balance yet gets one, linked to them.
    conditional {
      if ($account_id == 0) {
        function.run "balance/ensure_account" {
          input = {
            email_canonical: $referrer_balance.email_canonical
            feud_player_id : $referral.referrer_player_id
            linked_via     : "referral"
          }
        } as $ensured

        var.update $account_id {
          value = $ensured.account_id
        }
      }
    }

    db.transaction {
      stack {
        function.run "balance/apply" {
          input = {
            account_id    : $account_id
            idem_key      : "ref_first:" ~ ($referral.id|to_text)
            kind          : "referral_credit"
            credit_delta  : $reward_cents
            feud_id       : $referral.feud_id
            feud_player_id: $referral.referrer_player_id
            topup_id      : $topup.id
            note          : "50% of referred player's first top-up"
            allow_frozen  : true
          }
        } as $_credited

        db.edit player_referral {
          field_name = "id"
          field_value = $referral.id
          data = {
            status               : "rewarded"
            rewarded_at          : "now"|to_timestamp
            trigger_purchase_kind: "topup"
            trigger_purchase_id  : $topup.id
          }
        } as $_rewarded
      }
    }
  }

  response = {rewarded: true, reward_cents: $reward_cents, account_id: $account_id}
  guid = "dmlxO-ORpPsecX-pNgpibQo0Qe4"
}
