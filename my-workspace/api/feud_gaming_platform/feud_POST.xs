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
  
    // Whether this feud is private (not listed on the Marketplace)
    bool is_private?
  
    // How many top players win this feud
    int winners_count?=1 filters=min:1|max:10
  
    // Optional item specifics
    json item_specifics?
  
    // What the prize includes, one entry per item
    json prize_includes?
  
    // What each winning place gets: one "Includes" list per place, 1st first
    json prize_includes_by_place?
    
    // Countries the feud is open to (ISO codes); empty means everywhere
    json allowed_countries?
  
    // Optional media attachments
    attachment[]? item_media?
  }

  stack {
    function.run "feud/create_feud" {
      input = {
        user_id                : $auth.id
        title                  : $input.title
        description            : $input.description
        item_media             : $input.item_media
        item_specifics         : $input.item_specifics
        prize_includes         : $input.prize_includes
        prize_includes_by_place: $input.prize_includes_by_place
        allowed_countries: $input.allowed_countries
        game_id                : $input.game_id
        end_time               : $input.end_time
        is_private             : $input.is_private
        winners_count          : $input.winners_count
      }
    } as $feud
  }

  response = $feud
  guid = "oHEhoSZ6zT-IAMFWd2_JyiCSMbk"
}