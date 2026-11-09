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
  
    // How many top players win this feud
    int winners_count? filters=min:1|max:10
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/update_feud" {
      input = {
        feud_id                : $feud.id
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
        status                 : $input.status
        delete_at              : $input.delete_at
        is_private             : $input.is_private
        winners_count          : $input.winners_count
      }
    } as $feud
  }

  response = $feud
  guid = "mKym30aqUpbmX6m4pFeILi03QX4"
}