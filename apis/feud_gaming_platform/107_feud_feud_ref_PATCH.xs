// Update feud listing
query "feud/{feud_ref}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to update
    text feud_ref filters=trim|min:1
  
    // Item title for the feud listing
    text title? filters=trim
  
    // Item description for the feud listing
    text description? filters=trim
  
    // Optional list of item media attachments
    attachment[] item_media?
  
    // Optional item specifics as JSON (label/value pairs)
    json item_specifics?
  
    // Game id from the game library
    int game_id?
  
    // Feud end time
    timestamp end_time?
  
    // Entry fee in USD (max $20)
    decimal entry_fee_usd? filters=min:0|max:20
  
    // Optional status override
    enum status? {
      values = [
        "draft"
        "active"
        "ended"
        "pending_confirmation"
        "completed"
        "cancelled"
        "disputed"
        "refunded"
      ]
    
    }
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/update_feud" {
      input = {
        feud_id       : $feud.id
        user_id       : $auth.id
        title         : $input.title
        description   : $input.description
        item_specifics: $input.item_specifics
        item_media    : $input.item_media
        game_id       : $input.game_id
        end_time      : $input.end_time
        entry_fee_usd : $input.entry_fee_usd
        status        : $input.status
      }
    } as $feud
  }

  response = $feud
}