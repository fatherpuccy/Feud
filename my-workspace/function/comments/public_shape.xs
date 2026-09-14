// Public shape of a feud_comment row for the comment section. A deleted comment
// keeps its place in the thread (its replies still hang off it) but exposes no
// message, media or author.
function "comments/public_shape" {
  input {
    json comment
  }

  stack {
    var $c {
      value = $input.comment
    }

    var $deleted {
      value = ($c.is_deleted|first_notnull:false) == true
    }

    var $message {
      value = ""
    }

    var $author {
      value = null
    }

    var $media {
      value = null
    }

    conditional {
      if ($deleted == false) {
        var.update $message {
          value = $c.message|first_notnull:""
        }

        var.update $author {
          value = {
            type     : ($c.author_type|first_notnull:"player")
            player_id: $c.feud_player_id
            user_id  : $c.author_user_id
            username : $c.player_username_snapshot
          }
        }
      }
    }

    conditional {
      if ($deleted == false && $c.media_type == "gif") {
        var.update $media {
          value = {
            type  : "gif"
            url   : $c.media_url
            image : null
            width : $c.media_width
            height: $c.media_height
          }
        }
      }
    }

    // The image object is returned whole; the frontend resolves its URL the same
    // way it does for every other Xano image.
    conditional {
      if ($deleted == false && $c.media_type == "image") {
        var.update $media {
          value = {
            type  : "image"
            url   : null
            image : $c.media_image
            width : $c.media_width
            height: $c.media_height
          }
        }
      }
    }

    // Filters with an argument are wrapped in parentheses: left bare at the end of
    // a line, the argument runs into the next key and that key is dropped.
    var $shaped {
      value = {
        id                     : $c.id
        feud_id                : $c.feud_id
        parent_comment_id      : $c.parent_comment_id
        root_comment_id        : $c.root_comment_id
        depth                  : ($c.depth|first_notnull:0)
        created_at             : $c.created_at
        is_deleted             : $deleted
        author                 : $author
        message                : $message
        media                  : $media
        flagged_for_admin      : ($c.flagged_for_admin|first_notnull:false) == true
        like_count             : ($c.like_count|first_notnull:0)
        reply_count            : ($c.reply_count|first_notnull:0)
        host_reply_message     : $c.host_reply_message
        host_reply_at          : $c.host_reply_at
        host_username_snapshot : $c.host_username_snapshot
        admin_reply_message    : $c.admin_reply_message
        admin_reply_at         : $c.admin_reply_at
        admin_username_snapshot: $c.admin_username_snapshot
      }
    }
  }

  response = $shaped
  guid = "qC3mjGmpnDL_CShqhNJBdN0NHwI"
}
