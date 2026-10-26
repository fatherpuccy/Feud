// One person's star rating of a game. A person (by email) rates each game once:
// rating it again, from any feud on that game, updates the same row. The
// game's average and count are kept on game_library so the library can sort by them.
table game_rating {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    timestamp updated_at?
    int game_id {
      table = "game_library"
    }

    // Feud and registration the rating was last given from.
    int feud_id {
      table = "feud"
    }

    int feud_player_id {
      table = "feud_player"
    }

    // Lowercased player email, so the same person registering for several feuds
    // on one game still counts once.
    text rater_email filters=trim|lower

    int stars filters=min:1|max:5
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "game_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [
        {name: "game_id", op: "asc"}
        {name: "rater_email", op: "asc"}
      ]
    }
  ]
  guid = "LoGZLOnE6AOq7vTToE0gMdAJ7kE"
}
