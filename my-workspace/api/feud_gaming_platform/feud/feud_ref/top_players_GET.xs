// Get top 10 fastest players for a feud by score_time_ms
query "feud/{feud_ref}/top_players" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud slug or id
    text feud_ref filters=trim|min:1
  
    // Number of top players to return (max 100)
    int limit?=10 filters=min:1|max:100
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    // Get top players ordered by fastest time (ascending)
    // Only include players who have completed the game (score_time_ms > 0)
    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id && $db.feud_player.score_time_ms > 0
      sort = {feud_player.score_time_ms: "asc"}
      return = {type: "list"}
    } as $top_players
  }

  response = $top_players
  guid = "ZK5jncf1vYUYzG84FZ45hYNFXfk"
}