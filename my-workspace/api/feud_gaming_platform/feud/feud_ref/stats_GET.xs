// Lightweight per-feud analytics: players, attempts, and impressions counts
query "feud/{feud_ref}/stats" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud slug or id to fetch stats for
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud

    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id
      return = {type: "count"}
    } as $players_count

    db.query feud_attempt {
      where = $db.feud_attempt.feud_id == $feud.id
      return = {type: "count"}
    } as $attempts_count
  }

  response = {
    feud_id        : $feud.id
    status         : $feud.status
    players_count  : $players_count
    attempts_count : $attempts_count
    impressions_count: $feud.impressions_count|first_notnull:0
  }
  guid = "jYN21utCmbb_9xbsQi0z4s3cUfM"
}
