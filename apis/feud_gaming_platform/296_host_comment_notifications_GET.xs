// List Ask the Host notifications for feuds owned by the authenticated user.
// Derives ownership from feud.user_id instead of relying on stored host_user_id.
query "host/comment_notifications" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int page?=1 filters=min:1
    int per_page?=100 filters=min:1|max:200
  }

  stack {
    // Single JOIN query replaces the previous N+1 pattern (1 feud list query + N comment queries).
    // Fetches all comments for feuds owned by the authenticated user in one round-trip.
    db.query feud_comment {
      join = {
        feud: {
          table: "feud"
          where: $db.feud_comment.feud_id == $db.feud.id
        }
      }
    
      where = $db.feud.user_id == $auth.id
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
  
    // Count unaddressed (open) comments — separate single-row aggregate query
    db.query feud_comment {
      join = {
        feud: {
          table: "feud"
          where: $db.feud_comment.feud_id == $db.feud.id
        }
      }
    
      where = $db.feud.user_id == $auth.id && $db.feud_comment.status == "open"
      return = {type: "count"}
    } as $unaddressed_count
  }

  response = {
    items            : $comments.items
    total            : $comments.total
    unaddressed_count: $unaddressed_count
  }
}