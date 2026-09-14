// List Ask the Host notifications for feuds owned by the authenticated user.
// Returns both original player comments and player follow-ups (after host replies).
// Derives ownership from feud.user_id instead of relying on stored host_user_id.
query "host/comment_notifications" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int page?=1 filters=min:1
    int per_page?=100 filters=min:1|max:200
  }

  stack {
    // Fetch all comments for feuds owned by the authenticated user
    db.query feud_comment {
      join = {
        feud: {
          table: "feud"
          where: $db.feud_comment.feud_id == $db.feud.id
        }
      }
    
      where = $db.feud.user_id == $auth.id && ($db.feud_comment.author_type == null || $db.feud_comment.author_type != "host") && ($db.feud_comment.is_deleted == null || $db.feud_comment.is_deleted == false)
      sort = {feud_comment.created_at: "desc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $comments
  
    // Count unaddressed (open) comments
    db.query feud_comment {
      join = {
        feud: {
          table: "feud"
          where: $db.feud_comment.feud_id == $db.feud.id
        }
      }
    
      where = $db.feud.user_id == $auth.id && $db.feud_comment.status == "open" && ($db.feud_comment.author_type == null || $db.feud_comment.author_type != "host") && ($db.feud_comment.is_deleted == null || $db.feud_comment.is_deleted == false)
      return = {type: "count"}
    } as $unaddressed_count
  
    // Fetch all player follow-ups for this host's feuds
    db.query feud_comment_followup {
      join = {
        feud: {
          table: "feud"
          where: $db.feud_comment_followup.feud_id == $db.feud.id
        }
      }
    
      where = $db.feud.user_id == $auth.id
      sort = {feud_comment_followup.created_at: "desc"}
      return = {type: "list"}
    } as $followups
  
    // Count unread follow-ups
    db.query feud_comment_followup {
      join = {
        feud: {
          table: "feud"
          where: $db.feud_comment_followup.feud_id == $db.feud.id
        }
      }
    
      where = $db.feud.user_id == $auth.id && $db.feud_comment_followup.read_by_host == false
      return = {type: "count"}
    } as $unread_followups_count
  
    // Shape followup items to match the comment notification shape
    var $followup_items {
      value = []
    }
  
    foreach ($followups) {
      each as $fu {
        var $shaped {
          value = {
            id                      : $fu.id
            created_at              : $fu.created_at
            feud_id                 : $fu.feud_id
            feud_player_id          : $fu.feud_player_id
            player_username_snapshot: $fu.player_username_snapshot
            message                 : $fu.message
            feud_title_snapshot     : $fu.feud.title|first_notnull:""
            feud_slug_snapshot      : $fu.feud.slug|first_notnull:""
            status                  : "followup"
            notification_type       : "followup"
            parent_comment_id       : $fu.feud_comment_id
            read_by_host            : $fu.read_by_host
          }
        }
      
        array.push $followup_items {
          value = $shaped
        }
      }
    }
  
    var $total_unaddressed {
      value = $unaddressed_count + $unread_followups_count
    }
  }

  response = $comments
    |set:"unaddressed_count":$total_unaddressed
    |set:"followup_items":$followup_items
    |set:"unread_followups_count":$unread_followups_count
  guid = "btmIAJLrNYD5j8PEb5qxVskyd4Q"
}