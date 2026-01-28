// List completed/disputed feuds for the logged-in seller with their winner (if any)
query "feud/my_completed_winners" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
  }

  stack {
    db.query feud {
      where = $db.feud.user_id == $auth.id && ($db.feud.status == "completed" || $db.feud.status == "disputed")
      sort = {feud.created_at: "desc"}
      return = {type: "list"}
    } as $feuds
  
    var $items {
      value = []
    }
  
    foreach ($feuds) {
      each as $f {
        db.query winner {
          where = $db.winner.feud_id == $f.id
          sort = {winner.created_at: "asc"}
          return = {type: "single"}
        } as $w
      
        array.push $items {
          value = {
            feud_id    : $f.id
            feud_slug  : $f.slug
            feud_title : $f.title
            feud_status: $f.status
            created_at : $f.created_at
            winner     : $w == null ? null : {
                feud_player_id: $w.feud_player_id
                best_time_ms  : $w.best_time_ms
                username      : $w.username
                full_name     : $w.full_name
                email         : $w.email
                address       : $w.address
                phone         : $w.phone
              }
          }
        }
      }
    }
  
    var $rows {
      value = {
        items      : $items
        page       : 1
        per_page   : $items|count
        total_items: $items|count
        total_pages: 1
      }
    }
  }

  response = $rows
}