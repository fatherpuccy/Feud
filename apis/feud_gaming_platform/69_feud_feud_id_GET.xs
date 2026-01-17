// Get feud by slug or id
query "feud/{feud_ref}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud_base
  
    db.query feud {
      join = {
        game_library: {
          table: "game_library"
          where: $db.feud.game_id == $db.game_library.id
        }
        user        : {table: "user", where: $db.feud.user_id == $db.user.id}
      }
    
      where = $db.feud.id == $feud_base.id
      return = {type: "single"}
    } as $feud
  }

  response = $feud
}