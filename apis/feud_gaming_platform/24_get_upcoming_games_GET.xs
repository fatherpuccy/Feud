// Retrieves a list of upcoming games, ordered by their start window.
query get_upcoming_games verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    // Fetch games from the 'game' table that have a start window in the future.
    db.query game {
      where = $db.game.start_window > now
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
    } as $upcoming_games
  }

  response = $upcoming_games
}