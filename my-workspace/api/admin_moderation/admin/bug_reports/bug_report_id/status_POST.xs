// Move a bug report through new -> in_progress -> resolved, optionally with a
// private note for the team.
query "admin/bug_reports/{bug_report_id}/status" verb=POST {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    int bug_report_id filters=min:1
    enum status {
      values = ["new", "in_progress", "resolved"]
    }

    // Replaces the note when sent; left alone when omitted.
    text admin_note? filters=trim|max:2000
  }

  stack {
    db.get bug_report {
      field_name = "id"
      field_value = $input.bug_report_id
    } as $report

    precondition ($report != null) {
      error_type = "notfound"
      error = "Bug report not found."
    }

    var $note {
      value = $report.admin_note
    }

    conditional {
      if ($input.admin_note != null) {
        var.update $note {
          value = $input.admin_note
        }
      }
    }

    db.edit bug_report {
      field_name = "id"
      field_value = $report.id
      data = {
        status                    : $input.status
        admin_note                : $note
        status_changed_at         : "now"|to_timestamp
        status_changed_by_admin_id: $auth.id
      }
    } as $updated
  }

  response = {success: true, data: $updated, error: null}
  guid = "wFZrpcm3ydEeS7gLgJpLcD6c-n0"
}
