//  Free Boost usage (owner's rule, 2026-11-22): $5 per person (email) when they
//  first register. After that, another $5 once 72 hours have passed since the
//  last grant, but ONLY if their usage (paid + credit) is below $0.75
//  (changed 2026-12-03; it used to stack every 72h unconditionally). It replaces the
//  free boosts that registration and the 72-hour refill used to hand out.
// 
//  Free credit: spent before topped-up money, never revenue, no host payout.
// 
//  Called on registration and whenever the boost panel loads, so a grant lands
//  the first time the player shows up after their 72 hours are up. Someone
//  away for a month gets one $5 on return, not ten.
// 
//  One allowance per email: a player whose email already has usage they
//  haven't proved is theirs (needs_proof) triggers nothing; their linked
//  players earn it for the account. Grants are numbered per account and the
//  number is the idem_key ("free_grant:<account>:<n>"), so two callers at
//  once can't both pay the same one.
function "balance/free_grant_due" {
  input {
    int feud_player_id
  }

  stack {
    var $grant_cents {
      value = 500
    }
  
    var $period_secs {
      value = 72 * 3600
    }
  
    var $low_cents {
      value = 75
    }
  
    function.run "balance/player_account" {
      input = {feud_player_id: $input.feud_player_id}
    } as $acct
  
    conditional {
      if ($acct.status == "no_email" || $acct.status == "needs_proof") {
        return {
          value = {granted_cents: 0, reason: $acct.status}
        }
      }
    }
  
    var $account_id {
      value = $acct.account_id
    }
  
    conditional {
      if ($account_id == 0) {
        function.run "balance/ensure_account" {
          input = {
            email_canonical: $acct.email_canonical
            feud_player_id : $input.feud_player_id
            linked_via     : "created"
          }
        } as $ensured
      
        var.update $account_id {
          value = $ensured.account_id
        }
      }
    }
  
    db.query boost_balance_txn {
      where = $db.boost_balance_txn.account_id == $account_id && $db.boost_balance_txn.kind == "free_grant"
      sort = {boost_balance_txn.seq: "desc"}
      return = {type: "list"}
    } as $grants
  
    var $grant_count {
      value = $grants|count
    }
  
    var $due {
      value = $grant_count == 0
    }
  
    conditional {
      if ($grant_count > 0) {
        var $last_grant {
          value = $grants|first
        }
      
        var $since_secs {
          value = (("now"|to_ms) - ($last_grant.created_at|to_ms)) / 1000
        }
      
        var $total_cents {
          value = $acct.total_cents|first_notnull:0
        }
      
        // Renewal only when usage has run low (owner's rule, 2026-12-03):
        // 72h since the last grant AND total usage under $0.75.
        conditional {
          if ($since_secs >= $period_secs && $total_cents < $low_cents) {
            var.update $due {
              value = true
            }
          }
        }
      }
    }
  
    conditional {
      if ($due == false) {
        return {
          value = {granted_cents: 0, reason: "not due"}
        }
      }
    }
  
    var $next_number {
      value = $grant_count + 1
    }
  
    var $granted {
      value = 0
    }
  
    // A frozen account, or a second caller that took this grant number first,
    // makes apply throw; neither should break the caller.
    try_catch {
      try {
        function.run "balance/apply" {
          input = {
            account_id    : $account_id
            idem_key      : "free_grant:" ~ ($account_id|to_text) ~ ":" ~ ($next_number|to_text)
            kind          : "free_grant"
            credit_delta  : $grant_cents
            feud_player_id: $input.feud_player_id
            note          : "Free Boost usage"
          }
        } as $applied
      
        conditional {
          if ($applied.applied) {
            var.update $granted {
              value = $grant_cents
            }
          }
        }
      }
    
      catch {
        var $_grant_error {
          value = $error.message
        }
      }
    }
  }

  response = {granted_cents: $granted, grant_number: $next_number}
  guid = "CHDb5kBehWIW8DfNVsGD3WnL2bY"
}