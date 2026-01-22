// Creates a new feud listing (generates slug, validates game/status via shared function)
query feud verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Title of the feud
    text title filters=trim
  
    // Description of the feud
    text description filters=trim
  
    // ID of the game
    int game_id {
      table = "game_library"
    }
  
    // End time of the feud
    timestamp end_time
  
    // Entry fee in USD
    decimal entry_fee_usd? filters=min:0
  
    // Optional item specifics
    json item_specifics?
  
    // Optional media attachments
    attachment[] item_media?
  }

  stack {
    function.run "feud/create_feud" {
      input = {
        user_id       : $auth.id
        title         : $input.title
        description   : $input.description
        item_media    : $input.item_media
        item_specifics: $input.item_specifics
        game_id       : $input.game_id
        end_time      : $input.end_time
        entry_fee_usd : $input.entry_fee_usd
      }
    } as $feud
  }

  response = $feud
}