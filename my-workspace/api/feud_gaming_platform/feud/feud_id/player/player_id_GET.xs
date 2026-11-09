// Get a player's details by feud ID and player ID
query "feud/{feud_id}/player/{player_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.id == $input.player_id
      return = {type: "list"}
    } as $players
  
    var $player {
      value = $players|first
    }
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }
  
    // The stars this person gave the feud's game (0 = not rated yet). Matched
    // by email, the same way rate_game stores it.
    var $rater_email {
      value = (($player.email|first_notnull:"")|to_text)|trim|to_lower
    }
  
    conditional {
      if ($rater_email == "") {
        var.update $rater_email {
          value = "player:" ~ $player.id
        }
      }
    }
  
    var $my_game_rating {
      value = 0
    }
  
    conditional {
      if (($feud.game_id|first_notnull:0) > 0) {
        db.query game_rating {
          where = $db.game_rating.game_id == $feud.game_id && $db.game_rating.rater_email == $rater_email
          return = {type: "single"}
        } as $rating_row
      
        conditional {
          if ($rating_row != null) {
            var.update $my_game_rating {
              value = $rating_row.stars
            }
          }
        }
      }
    }
  
    // Players who joined with this player's referral code, and how many free
    // passes those referrals have earned: one per referred buyer, plus one per
    // 10 players referred.
    db.query player_referral {
      where = $db.player_referral.referrer_player_id == $player.id
      return = {type: "count"}
    } as $referrals_count
  
    db.query player_referral {
      where = $db.player_referral.referrer_player_id == $player.id && $db.player_referral.status == "rewarded"
      return = {type: "count"}
    } as $purchase_rewards_count
  
    // A milestone counts once rewarded: boosts since 2026-11-09, a pass before.
    db.query player_referral_milestone {
      where = $db.player_referral_milestone.referrer_player_id == $player.id && ($db.player_referral_milestone.reward_boosts_each > 0 || $db.player_referral_milestone.reward_pass_purchase_id > 0)
      return = {type: "count"}
    } as $milestone_rewards_count
  
    var $referral_rewards_count {
      value = $purchase_rewards_count + $milestone_rewards_count
    }
  
    // Return player data without sensitive fields
    var $player_data {
      value = ```
        {
          id                : $player.id
          feud_id           : $player.feud_id
          full_name         : $player.full_name
          email             : $player.email
          phone             : $player.phone
          username          : $player.username
          profile_picture   : $player.profile_picture
          referral_code     : $player.referral_code
          referrer_code_used: $player.referrer_code_used
          attempts_available: $player.attempts_available|first_notnull:0
          boosts_available  : $player.boosts_available|first_notnull:0
          score_time_ms     : $player.score_time_ms
          status            : $player.status
          created_at        : $player.created_at
          my_game_rating    : $my_game_rating
          referrals_count   : $referrals_count
          referral_rewards_count: $referral_rewards_count
        }
        ```
    }
  }

  response = $player_data
  guid = "z0Xa8mbWFJxrl8KEElFz-uxwKaw"
}