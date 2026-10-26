// Whether a referral code belongs to a player in this feud. Lets the
// registration form flag a mistyped code before the player submits. Codes are
// usernames, which the public leaderboard already shows, so this reveals nothing new.
query "feud/{feud_id}/check_referral_code" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text code filters=trim|min:1|max:100
  }

  stack {
    function.run "referral/find_player_by_code" {
      input = {feud_id: $input.feud_id, code: $input.code}
    } as $referrer

    var $valid {
      value = $referrer != null
    }
  }

  response = {valid: $valid}
  guid = "JYlNlqskE7Alpqv8NLvW-Hw40d4"
}
