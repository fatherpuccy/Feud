// A bug a visitor reported from the "Report a bug" link in the site footer.
// Anyone can file one (no login). The admin panel lists them and moves each
// through new -> in_progress -> resolved.
table bug_report {
  auth = false

  schema {
    int id
    timestamp created_at?=now

    // What the visitor wrote: what happened, what they expected, steps.
    text description filters=trim

    // Optional address so the team can follow up.
    text contact_email? filters=trim|lower

    // Captured automatically by the page the report was sent from.
    text page_url? filters=trim

    text user_agent? filters=trim
    text viewport? filters=trim
    enum status {
      values = ["new", "in_progress", "resolved"]
    }

    // Private note for the team, set from the admin panel.
    text admin_note? filters=trim

    timestamp status_changed_at?
    int status_changed_by_admin_id?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
  guid = "UFHN2CfuvMnx6Bxs68DvJSN-S9w"
}
