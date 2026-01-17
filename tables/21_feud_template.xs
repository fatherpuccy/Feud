// Stores template configurations for FeudPublic pages.
table feud_template {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // Unique code for each template (e.g., TEMPLATE_A).
    text code? filters=trim
  
    // Optional display name for the template.
    text name? filters=trim
  
    // Indicates if the template is currently active and available for use.
    bool is_active?
  
    // Optional numerical value to determine the display order of the templates.
    int sort_order?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "gin", field: [{name: "xdo", op: "jsonb_path_op"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}