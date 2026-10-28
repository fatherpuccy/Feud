// Bug reports visitors sent from the site footer, newest first. "open" (the
// default) is everything not yet resolved.
query "admin/bug_reports" verb=GET {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    enum status?=open {
      values = ["open", "new", "in_progress", "resolved", "all"]
    }

    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    // One where-clause with the status branches folded in, the same proven
    // form as admin/comments/notifications (an "as" binding inside separate
    // conditional blocks doesn't propagate back out).
    db.query bug_report {
      where = ($input.status == "all") || ($input.status == "open" && $db.bug_report.status != "resolved") || ($input.status != "all" && $input.status != "open" && $db.bug_report.status == $input.status)
      sort = {bug_report.created_at: "desc"}
      return = {
        type  : "list"
        paging: {page: $input.page, per_page: $input.per_page}
      }
    } as $rows

    db.query bug_report {
      where = ($input.status == "all") || ($input.status == "open" && $db.bug_report.status != "resolved") || ($input.status != "all" && $input.status != "open" && $db.bug_report.status == $input.status)
      return = {type: "count"}
    } as $total

    var $total_pages {
      value = (($total + $input.per_page - 1) / $input.per_page)|to_int
    }

    // For the sidebar badge, whichever tab is open.
    db.query bug_report {
      where = $db.bug_report.status == "new"
      return = {type: "count"}
    } as $new_count

    var $out {
      value = {
        success: true
        data   : {
          items    : $rows.items ?? []
          paging   : {
            page       : $input.page
            per_page   : $input.per_page
            total      : $total
            total_pages: $total_pages
          }
          new_count: $new_count
        }
        error  : null
      }
    }
  }

  response = $out
  guid = "5pkYjoVLOjAL8XYCn-HcZOowofQ"
}
