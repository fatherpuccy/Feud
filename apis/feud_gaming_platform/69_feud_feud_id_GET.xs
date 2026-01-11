// Get feud by id
query "feud/{feud_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud id
    int feud_id? filters=min:1
  }

  stack {
    db.query feud {
      where = $db.feud.id == $input.feud_id
      join = {
        game: {
          table: "game"
          where: $db.feud.game_id == $db.game.id
        }
        seller: {
          table: "user"
          where: $db.feud.seller_user_id == $db.user.id
        }
      }
      eval = {
        game: $db.game
        seller_user: {
          id: $db.user.id
          username: $db.user.username
          email: $db.user.email
          first_name: $db.user.first_name
          last_name: $db.user.last_name
          profile_picture: $db.user.profile_picture
          name: (($db.user.first_name|first_notempty:"" ) ~ " " ~ ($db.user.last_name|first_notempty:""))|trim|first_notempty:$db.user.username:$db.user.email
        }
        seller_username: $db.user.username
        seller_name: (($db.user.first_name|first_notempty:"" ) ~ " " ~ ($db.user.last_name|first_notempty:""))|trim|first_notempty:$db.user.username:$db.user.email
        seller_avatar: $db.user.profile_picture
      }
      return = {
        type: "single"
      }
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $feud
}