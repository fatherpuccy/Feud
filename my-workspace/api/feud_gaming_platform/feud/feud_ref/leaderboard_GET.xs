// List best times for a feud
query "feud/{feud_ref}/leaderboard" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud slug or id for leaderboard
    text feud_ref filters=trim|min:1
  
    // Page number
    int page?=1 filters=min:1
  
    // Items per page
    int per_page?=50 filters=min:1|max:100
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $feud.id && $db.feud_entry.best_time_ms != null
      sort = {feud_entry.best_time_ms: "asc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $entries
  }

  response = $entries
  guid = "GdoGKRCgfvbT_-y228BJUf0R8GQ"
}