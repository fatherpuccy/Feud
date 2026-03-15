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
    // Step 1: Get all feuds owned by the authenticated user
    db.query feud {
      where = $db.feud.user_id == $auth.id
      return = {type: "list"}
    } as $my_feuds
  
    // Step 2: Collect all comments for those feuds
    var $all_items {
      value = []
    }
  
    var $unaddressed_count {
      value = 0
    }
  
    foreach ($my_feuds.items ?? []) {
      each as $my_feud {
        db.query feud_comment {
          where = $db.feud_comment.feud_id == $my_feud.id
          sort = {feud_comment.created_at: "desc"}
          return = {type: "list"}
        } as $feud_comments
      
        foreach ($feud_comments.items ?? []) {
          each as $c {
            array.push $all_items {
              value = $c
            }
          
            conditional {
              if ($c.status == "open") {
                var.update $unaddressed_count {
                  value = $unaddressed_count + 1
                }
              }
            }
          }
        }
      }
    }
  }

  response = {items: $all_items, unaddressed_count: $unaddressed_count}
}