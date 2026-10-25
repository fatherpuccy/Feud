// Set or replace a player's profile picture. The page calls this right after
// registration (email or Google) with the session token registration returned,
// so a failed upload never costs the player their registration.
query "feud/{feud_id}/player/{player_id}/profile_picture" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim

    // Raw upload; turned into a stored image below. Size and type are checked
    // in the browser, since Xano file inputs don't expose them.
    file profile_picture

    // Extension of the picked file (jpg, png, webp or gif). Xano validates a
    // stored image by its file name, so the name has to carry one.
    text extension? filters=trim|lower
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }

    // A null column would otherwise poison the whole expression to null rather than false.
    var $authed {
      value = $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token
    }

    precondition ($authed) {
      error_type = "accessdenied"
      error = "Your session has expired. Log in again to change your picture."
    }

    function.run "utils/rate_limit_check" {
      input = {
        key           : "player_picture_hour:" ~ $player.id
        max_requests  : 10
        window_seconds: 3600
      }
    } as $hour_check

    var $extension {
      value = $input.extension|first_notnull:""
    }

    conditional {
      if ($extension == "jpeg") {
        var.update $extension {
          value = "jpg"
        }
      }
    }

    precondition ($extension == "jpg" || $extension == "png" || $extension == "webp" || $extension == "gif") {
      error_type = "inputerror"
      error = "Please choose a JPEG, PNG, WebP or GIF image."
    }

    storage.create_image {
      value = $input.profile_picture
      access = "public"
      filename = "player_" ~ $player.id ~ "." ~ $extension
    } as $picture

    db.edit feud_player {
      field_name = "id"
      field_value = $player.id
      data = {profile_picture: $picture}
    } as $updated
  }

  response = {success: true, profile_picture: $updated.profile_picture}
  guid = "rh8fUyZnyrGmZyqVfSilMJjiGJ4"
}
