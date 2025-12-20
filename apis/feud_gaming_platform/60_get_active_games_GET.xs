// This API retrieves a list of games that are currently active, meaning the current time falls within their start_window and end_window.
query get_active_games verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    // Fetch games from the 'game' table that are currently active (now is between start_window and end_window).
    db.query game {
      where = $db.game.start_window <= now && $db.game.end_window >= now
      sort = {game.start_window: "asc"}
      eval = {
        id           : $db.game.id
        title        : $db.game.title
        description  : $db.game.description
        start_window : $db.game.start_window
        end_window   : $db.game.end_window
        winner_prize : $db.game.winner_prize
        total_winners: $db.game.total_winners
        status       : $db.game.status
      }
    
      return = {type: "list"}
    } as $active_games
  }

  response = $active_games
}