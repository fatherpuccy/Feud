// Threaded comment section for a feud. Returns every comment (newest 500),
// every like and the legacy Ask the Host follow-ups as flat lists; the page
// builds the reply tree, the Top/New order and the liker avatars from them.
query "feud/{feud_ref}/thread" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    db.query feud_comment {
      where = $db.feud_comment.feud_id == $feud.id
      sort = {feud_comment.created_at: "desc"}
      return = {
        type  : "list"
        paging: {page: 1, per_page: 500, totals: true}
      }
    } as $rows
  
    db.query feud_comment_like {
      where = $db.feud_comment_like.feud_id == $feud.id
      sort = {feud_comment_like.created_at: "asc"}
      return = {type: "list"}
    } as $likes
  
    db.query feud_comment_followup {
      where = $db.feud_comment_followup.feud_id == $feud.id
      sort = {feud_comment_followup.created_at: "asc"}
      return = {type: "list"}
    } as $followups
  
    var $items {
      value = []
    }
  
    foreach ($rows.items ?? []) {
      each as $row {
        // A deleted comment with no replies left under it has nothing to hold up.
        var $hide {
          value = ($row.is_deleted|first_notnull:false) == true && ($row.reply_count|first_notnull:0) == 0
        }
      
        conditional {
          if ($hide == false) {
            function.run "comments/public_shape" {
              input = {comment: $row}
            } as $shaped
          
            array.push $items {
              value = $shaped
            }
          }
        }
      }
    }
  
    var $like_items {
      value = []
    }
  
    foreach ($likes) {
      each as $like {
        array.push $like_items {
          value = {
            comment_id: $like.feud_comment_id
            type      : $like.liker_type
            player_id : $like.feud_player_id
            user_id   : $like.user_id
            username  : $like.liker_username_snapshot
            created_at: $like.created_at
          }
        }
      }
    }
  
    // Pictures of the players who uploaded one, so comment and liker avatars can
    // show them; everyone else keeps their generated avatar.
    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id && $db.feud_player.profile_picture != null
      output = ["id", "profile_picture"]
      return = {type: "list"}
    } as $pictured_players

    var $player_pictures {
      value = []
    }

    foreach ($pictured_players) {
      each as $pp {
        array.push $player_pictures {
          value = {player_id: $pp.id, picture: $pp.profile_picture}
        }
      }
    }

    var $result {
      value = $rows
        |set:"items":$items
        |set:"likes":$like_items
        |set:"legacy_followups":$followups
        |set:"player_pictures":$player_pictures
    }
  }

  response = $result
  guid = "8666rjRmMiQwgEZPnf0fK8Li0Jg"
}