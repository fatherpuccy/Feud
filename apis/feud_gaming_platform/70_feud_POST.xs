// Create feud listing
query feud verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Item title for the feud listing
    text title filters=trim|min:1
  
    // Item description for the feud listing
    text description filters=trim|min:1
  
    // Optional list of item media attachments
    attachment[] item_media?
  
    // Game id from the game library
    int game_id filters=min:1
  
    // Feud start time
    timestamp start_time
  }

  stack {
    function.run "feud/create_feud" {
      input = {
        seller_user_id: $auth.id
        title         : $input.title
        description   : $input.description
        item_media    : $input.item_media
        game_id       : $input.game_id
        start_time    : $input.start_time
      }
    } as $feud
  }

  response = $feud
}