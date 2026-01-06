// Update feud listing
query "feud/{feud_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to update
    int feud_id? filters=min:1
  
    // Item title for the feud listing
    text title filters=trim|min:1
  
    // Item description for the feud listing
    text description filters=trim|min:1
  
    // Optional list of item media attachments
    attachment[] item_media?
  
    // Optional item specifics as JSON (label/value pairs)
    json item_specifics?
  
    // Game id from the game library
    int game_id filters=min:1
  
    // Feud start time
    timestamp start_time
  
    // Entry fee in USD (max $20)
    decimal entry_fee_usd filters=min:0|max:20
  }

  stack {
    function.run "feud/update_feud" {
      input = {
        feud_id       : $input.feud_id
        seller_user_id: $auth.id
        title         : $input.title
        description   : $input.description
        item_specifics: $input.item_specifics
        item_media    : $input.item_media
        game_id       : $input.game_id
        start_time    : $input.start_time
        entry_fee_usd : $input.entry_fee_usd
      }
    } as $feud
  }

  response = $feud
}