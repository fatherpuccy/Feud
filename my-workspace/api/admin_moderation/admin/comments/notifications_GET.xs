// List Ask the Host questions flagged for platform moderators (player typed
// "@feud" anywhere in their message). The flag is permanent history — it is
// never cleared once set, so "answered" here is derived from whether an
// admin_reply_message has been posted, not from the flag itself.
query "admin/comments/notifications" verb=GET {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    enum status?=unanswered {
      values = ["unanswered", "answered", "all"]
    }
  
    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    // A single unconditional query with the status branches folded into one
    // where-clause — assigning $rows from inside three separate nested
    // conditional blocks left it stuck at its predeclared null in practice,
    // since a db.query's "as" binding inside a conditional doesn't propagate
    // back out to the enclosing scope the way var.update does.
    db.query feud_comment {
      where = $db.feud_comment.flagged_for_admin == true && (($input.status == "all") || ($input.status == "unanswered" && ($db.feud_comment.admin_reply_message == null || $db.feud_comment.admin_reply_message == "")) || ($input.status == "answered" && $db.feud_comment.admin_reply_message != null && $db.feud_comment.admin_reply_message != ""))
      sort = {feud_comment.created_at: "desc"}
      return = {
        type  : "list"
        paging: {page: $input.page, per_page: $input.per_page}
      }
    } as $rows
  
    var $items {
      value = []
    }
  
    foreach ($rows.items ?? []) {
      each as $c {
        // A reply carries the comment it answers (and the Feud answer on it, if
        // any), so the admin reads it in context.
        var $parent_context {
          value = null
        }

        conditional {
          if (($c.parent_comment_id|first_notnull:0) > 0) {
            db.get feud_comment {
              field_name = "id"
              field_value = $c.parent_comment_id
            } as $parent

            conditional {
              if ($parent != null) {
                var.update $parent_context {
                  value = {
                    id                     : $parent.id
                    author_username        : $parent.player_username_snapshot
                    message                : $parent.message
                    admin_username_snapshot: $parent.admin_username_snapshot
                    admin_reply_message    : $parent.admin_reply_message
                    is_deleted             : $parent.is_deleted
                  }
                }
              }
            }
          }
        }

        array.push $items {
          value = {
            id                      : $c.id
            feud_id                 : $c.feud_id
            feud_title_snapshot     : $c.feud_title_snapshot
            feud_slug_snapshot      : $c.feud_slug_snapshot
            player_username_snapshot: $c.player_username_snapshot
            message                 : $c.message
            created_at              : $c.created_at
            host_reply_message      : $c.host_reply_message
            host_reply_at           : $c.host_reply_at
            admin_id                : $c.admin_id
            admin_username_snapshot : $c.admin_username_snapshot
            admin_reply_message     : $c.admin_reply_message
            admin_reply_at          : $c.admin_reply_at
            status                  : $c.status
            parent_comment_id       : $c.parent_comment_id
            parent                  : $parent_context
          }
        }
      }
    }
  
    // A dedicated count query rather than reading .total off the list
    // query's paging metadata — the same proven pattern already used for
    // unanswered_count just below, kept consistent rather than relying on a
    // paging-metadata field path that turned out not to resolve reliably.
    db.query feud_comment {
      where = $db.feud_comment.flagged_for_admin == true && (($input.status == "all") || ($input.status == "unanswered" && ($db.feud_comment.admin_reply_message == null || $db.feud_comment.admin_reply_message == "")) || ($input.status == "answered" && $db.feud_comment.admin_reply_message != null && $db.feud_comment.admin_reply_message != ""))
      return = {type: "count"}
    } as $total
  
    var $total_pages {
      value = (($total + $input.per_page - 1) / $input.per_page)|to_int
    }
  
    // Independent of the status filter/pagination above, so the frontend can
    // show a persistent badge count regardless of which tab is selected.
    db.query feud_comment {
      where = $db.feud_comment.flagged_for_admin == true && ($db.feud_comment.admin_reply_message == null || $db.feud_comment.admin_reply_message == "")
      return = {type: "count"}
    } as $unanswered_count
  
    var $data {
      value = {
        items           : $items
        paging          : {
          page      : $input.page
          per_page  : $input.per_page
          total     : $total
          total_pages: $total_pages
        }
        unanswered_count: $unanswered_count
      }
    }
  
    var $out {
      value = {success: true, data: $data, error: null}
    }
  }

  response = $out
  guid = "EiQcMj6t0UpZ8Lz2dQgfHyRcJ4yc"
}