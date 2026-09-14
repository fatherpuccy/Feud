// One like per person per comment in the public Feud comment section. Likes are
// public: the page shows who liked a comment as a row of avatars.
table feud_comment_like {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_comment_id {
      table = "feud_comment"
    }

    int feud_id {
      table = "feud"
    }

    enum liker_type {
      values = ["player", "host", "admin"]
    }

    int feud_player_id? {
      table = "feud_player"
    }

    int user_id? {
      table = "user"
    }

    text liker_username_snapshot filters=trim

    // "player:{id}" or "user:{id}". Unique per comment, so a person likes once.
    text liker_key filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_comment_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [
        {name: "feud_comment_id", op: "asc"}
        {name: "liker_key", op: "asc"}
      ]
    }
  ]
  guid = "IHUehQNrqfmErpsNXta45CrqMfA"
}
