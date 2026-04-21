// Add winner record
query winner verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    dblink {
      table = "winner"
    }
  }

  stack {
    db.add winner {
      data = {created_at: "now"}
    } as $winner
  }

  response = $winner
  guid = "2LJPB3HQwlPoyvZwp7LzG7YABGU"
}