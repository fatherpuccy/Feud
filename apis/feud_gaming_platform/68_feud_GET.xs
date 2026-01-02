// List feuds with optional filters
query feud verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Optional feud status filter
    enum status? {
      values = [
        "draft"
        "scheduled"
        "active"
        "ended"
        "pending_confirmation"
        "completed"
        "cancelled"
        "disputed"
        "refunded"
      ]
    
    }
  
    // Optional seller user id filter
    int seller_user_id?
  
    // Optional game id filter
    int game_id?
  
    // Page number
    int page?=1 filters=min:1
  
    // Items per page
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    db.query feud {
      where = $db.feud.status ==? $input.status && $db.feud.seller_user_id ==? $input.seller_user_id && $db.feud.game_id ==? $input.game_id
      sort = {feud.start_time: "asc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $feuds
  }

  response = $feuds
}