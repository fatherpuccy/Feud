// List Ask the Host notifications for active feuds owned by the authenticated user.
query "host/comment_notifications" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int page?=1 filters=min:1
    int per_page?=100 filters=min:1|max:200
  }

  stack {
    db.query feud_comment {
      where = $db.feud_comment.host_user_id == $auth.id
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
  
    db.query feud_comment {
      where = $db.feud_comment.host_user_id == $auth.id && $db.feud_comment.status == "open"
      return = {type: "count"}
    } as $unaddressed_count
  }

  response = {
    items            : $comments.items
    pagination       : $comments.pagination
    unaddressed_count: $unaddressed_count
  }
}