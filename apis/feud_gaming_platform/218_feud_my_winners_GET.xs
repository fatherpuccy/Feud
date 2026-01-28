// List winners for feuds owned by the logged-in seller
query "feud/my_winners" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
  }

  stack {
    db.query winner {
      sort = {winner.created_at: "desc"}
      return = {type: "list"}
    } as $all
  
    var $filtered {
      value = []
    }
  
    foreach ($all) {
      each as $w {
        // Prefer slug lookup; fall back to numeric id without hard casting
        var $slug {
          value = $w.feud_slug
        }
      
        var $f {
          value = null
        }
      
        conditional {
          if ($slug != null && $slug != "") {
            db.get feud {
              field_name = "slug"
              field_value = $slug
            } as $f
          }
        }
      
        conditional {
          if ($f != null && $f.user_id == $auth.id && ($f.status == "completed" || $f.status == "disputed")) {
            array.push $filtered {
              value = {
                feud_id    : $f.id
                feud_slug  : $f.slug
                feud_title : $f.title
                feud_status: $f.status
                created_at : $w.created_at
                winner     : {
                  feud_player_id    : $w.feud_player_id
                  best_time_ms      : $w.best_time_ms
                  username          : $w.username
                  full_name         : $w.full_name
                  email             : $w.email
                  address           : $w.address
                  phone             : $w.phone
                }
              }
            }
          }
        }
      }
    }
  
    var $rows {
      value = {
        items      : $filtered
        page       : 1
        per_page   : $filtered|count
        total_items: $filtered|count
        total_pages: 1
      }
    }
  }

  response = $rows
}