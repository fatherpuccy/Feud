// List best times for a feud
query "feud/{feud_id}/leaderboard" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud id for leaderboard
    int feud_id? filters=min:1
  
    // Page number
    int page?=1 filters=min:1
  
    // Items per page
    int per_page?=50 filters=min:1|max:100
  }

  stack {
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms != null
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
  guid = "S5L9To2mTh8QxDE5nRkE3GuxMtU"
}