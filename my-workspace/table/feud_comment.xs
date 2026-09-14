table feud_comment {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }

    int host_user_id {
      table = "user"
    }

    // Optional since the threaded comment section: host comments have no player.
    int feud_player_id? {
      table = "feud_player"
    }

    text player_username_snapshot filters=trim|min:1

    // Optional since the threaded comment section: a comment may be only an image or GIF.
    text message? filters=trim

    text feud_title_snapshot? filters=trim
    text feud_slug_snapshot? filters=trim
    text host_username_snapshot? filters=trim
    text host_reply_message? filters=trim
    timestamp host_reply_at?

    // Official platform answer, posted by a feud_admin on any feud. Kept apart
    // from the host fields so an admin reply never marks the host's question
    // as answered or overwrites what the host wrote.
    int admin_id? {
      table = "feud_admin"
    }

    text admin_username_snapshot? filters=trim
    text admin_reply_message? filters=trim
    timestamp admin_reply_at?
    enum status?=open {
      values = ["open", "replied"]
    }

    // Set at write time when the player's message contains "@feud" (case-insensitive).
    // Independent of status/host replies — a flagged comment can still be answered by
    // the host as normal; the flag only controls whether it also surfaces in the admin
    // notification list. Never cleared once set, even after an admin replies, since it
    // doubles as a permanent record that this was an @feud question.
    bool flagged_for_admin?

    // ---- Threaded comment section ----
    // Direct parent; null for a top-level comment.
    int parent_comment_id? {
      table = "feud_comment"
    }

    // Top-level comment of the thread; null for a top-level comment.
    int root_comment_id? {
      table = "feud_comment"
    }

    // 0 for top-level, parent's depth + 1 for replies.
    int depth?=0

    // Rows written before the threaded section are all player questions.
    enum author_type?=player {
      values = ["player", "host", "admin"]
    }

    // Set when the Feud host wrote the comment.
    int author_user_id? {
      table = "user"
    }

    enum media_type? {
      values = ["image", "gif"]
    }

    // Uploaded picture when media_type is "image".
    image? media_image?

    // Giphy URL when media_type is "gif".
    text media_url? filters=trim

    int media_width?
    int media_height?

    // Recounted after every like change so it can't drift.
    int like_count?=0

    // Direct replies only, recounted after every reply or delete.
    int reply_count?=0

    // Soft delete: the comment keeps its place in the thread but shows no content.
    bool is_deleted?=false

    timestamp deleted_at?
    enum deleted_by? {
      values = ["author", "host", "admin"]
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "host_user_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {
      type : "btree"
      field: [
        {name: "flagged_for_admin", op: "asc"}
        {name: "created_at", op: "desc"}
      ]
    }
    {type: "btree", field: [{name: "parent_comment_id", op: "asc"}]}
    {type: "btree", field: [{name: "root_comment_id", op: "asc"}]}
    {
      type : "btree"
      field: [
        {name: "feud_id", op: "asc"}
        {name: "parent_comment_id", op: "asc"}
      ]
    }
  ]

  guid = "ycI2WAqW9d8jKTAHur03s6o5irg"
}
