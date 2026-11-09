// Update feud listing
query "feud/{feud_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to update
    int feud_id? filters=min:1
  
    // Item title for the feud listing
    text title? filters=trim
  
    // Item description for the feud listing
    text description? filters=trim
  
    // Optional list of item media attachments
    attachment[]? item_media?
  
    // Optional item specifics as JSON (label/value pairs)
    json item_specifics?
  
    // What the prize includes, one entry per item
    json prize_includes?
  
    // What each winning place gets: one "Includes" list per place, 1st first
    json prize_includes_by_place?
    
    // Countries the feud is open to (ISO codes); empty means everywhere
    json allowed_countries?
  
    // Game id from the game library
    int game_id?
  
    // Feud end time
    timestamp end_time?
  
    // Entry fee amount (in selected currency)
    decimal entry_fee_amount? filters=min:0
  
    // Entry fee currency (ISO 4217, lowercase)
    text entry_fee_currency? filters=trim
  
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
  
    // Scheduled deletion timestamp
    timestamp delete_at?
  
    // Whether this feud is private (not listed on the Marketplace)
    bool is_private?
  }

  stack {
    function.run "feud/update_feud" {
      input = {
        feud_id                : $input.feud_id
        user_id                : $auth.id
        title                  : $input.title
        description            : $input.description
        item_specifics         : $input.item_specifics
        prize_includes         : $input.prize_includes
        prize_includes_by_place: $input.prize_includes_by_place
        allowed_countries: $input.allowed_countries
        item_media             : $input.item_media
        game_id                : $input.game_id
        end_time               : $input.end_time
        entry_fee_amount       : $input.entry_fee_amount
        entry_fee_currency     : $input.entry_fee_currency
        status                 : $input.status
        delete_at              : $input.delete_at
        is_private             : $input.is_private
      }
    } as $feud
  }

  response = $feud
  guid = "bsLSl_kD1n2zA_eWXGHjeIo6ktg"
}