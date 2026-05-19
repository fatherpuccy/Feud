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
  
    // Entry fee amount (in selected currency)
    decimal entry_fee_amount? filters=min:0
  
    // Entry fee currency (ISO 4217, lowercase)
    text entry_fee_currency? filters=trim

    // Whether this is a free feud (no purchase required to play)
    bool is_free?=false

    // Whether this feud is private (not listed on the Marketplace)
    bool is_private?=false
  
    // Optional item specifics
    json item_specifics?
  
    // Optional media attachments
    attachment[] item_media?
  }

  stack {
    function.run "feud/create_feud" {
      input = {
        user_id           : $auth.id
        title             : $input.title
        description       : $input.description
        item_media        : $input.item_media
        item_specifics    : $input.item_specifics
        game_id           : $input.game_id
        end_time          : $input.end_time
        entry_fee_amount  : $input.entry_fee_amount
        entry_fee_currency: $input.entry_fee_currency
        is_free           : $input.is_free
        is_private        : $input.is_private
      }
    } as $feud
  }

  response = $feud
  guid = "2dBdvPV29w2jaGTSNlFfwO2L3KM"
}