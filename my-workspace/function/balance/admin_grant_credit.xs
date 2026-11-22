// Admin (`xano function run`): gift Boost usage to a player, as FREE credit.
// Free credit never counts as revenue and earns no host a payout, the same
// as referral rewards. The player is found by email within one feud; their
// usage account (shared across feuds by email) is created and linked to them
// if they have none. idem_key makes a repeated run a no-op, so the same gift
// can never land twice.
function "balance/admin_grant_credit" {
  input {
    int feud_id
    text email filters=trim|min:3
    int credit_cents filters=min:1|max:100000
    text idem_key filters=trim|min:1
    text note? filters=trim
  }

  stack {
    function.run "email/canonicalize" {
      input = {email: $input.email}
    } as $wanted

    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id
      return = {type: "list"}
    } as $players

    var $match {
      value = null
    }

    foreach ($players) {
      each as $p {
        conditional {
          if ($match == null) {
            var $stored {
              value = ($p.email_canonical|first_notnull:"")|to_text|trim
            }

            conditional {
              if ($stored == "") {
                function.run "email/canonicalize" {
                  input = {email: $p.email}
                } as $p_canon

                var.update $stored {
                  value = ($p_canon.canonical|first_notnull:"")|to_text
                }
              }
            }

            conditional {
              if ($stored == $wanted.canonical) {
                var.update $match {
                  value = $p
                }
              }
            }
          }
        }
      }
    }

    precondition ($match != null) {
      error_type = "notfound"
      error = "No player with that email in this feud"
    }

    function.run "balance/player_account" {
      input = {feud_player_id: $match.id}
    } as $before

    var $account_id {
      value = $before.account_id
    }

    conditional {
      if ($account_id == 0) {
        function.run "balance/ensure_account" {
          input = {
            email_canonical: $before.email_canonical
            feud_player_id : $match.id
            linked_via     : "created"
          }
        } as $ensured

        var.update $account_id {
          value = $ensured.account_id
        }
      }
    }

    function.run "balance/apply" {
      input = {
        account_id    : $account_id
        idem_key      : $input.idem_key
        kind          : "admin_adjust"
        credit_delta  : $input.credit_cents
        feud_id       : $input.feud_id
        feud_player_id: $match.id
        note          : $input.note
        allow_frozen  : true
      }
    } as $applied

    function.run "balance/player_account" {
      input = {feud_player_id: $match.id}
    } as $after
  }

  response = {
    player_id      : $match.id
    username       : $match.username
    status_before  : $before.status
    applied        : $applied.applied
    duplicate      : $applied.duplicate
    status_after   : $after.status
    paid_cents     : $after.paid_cents
    credit_cents   : $after.credit_cents
    total_cents    : $after.total_cents
  }
  guid = "jHcFhShXCPfWVKvSWK7-Uj4xKbk"
}
