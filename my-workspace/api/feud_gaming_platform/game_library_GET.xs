// List games in the game library
query game_library verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Optional status filter (defaults to active)
    enum status?=active {
      values = ["active", "inactive"]
    }
  
    // Page number
    int page?=1 filters=min:1
  
    // Items per page
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    db.query game_library {
      where = $db.game_library.status ==? $input.status
      sort = {game_library.title: "asc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $games
  }

  response = $games
  guid = "qp4Zw0SX70S6HQjVG0-zHnU6PqQ"
}