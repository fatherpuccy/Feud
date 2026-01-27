// List winners for feuds owned by the logged-in seller
query "feud/my_winners" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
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
        conditional {
          if ($w.feud_id_int != null) {
            db.get feud {
              field_name = "id"
              field_value = $w.feud_id_int
            } as $f
          
            conditional {
              if ($f != null && $f.user_id == $auth.id && ($f.status == "completed" || $f.status == "disputed")) {
                array.push $filtered {
                  value = {
                    winner_id         : $w.id
                    feud_id           : $w.feud_id_int
                    feud_player_id    : $w.feud_player_id
                    feud_status       : $f.status
                    feud_title        : $f.title
                    best_time_ms      : $w.best_time_ms
                    full_name         : $w.full_name
                    email             : $w.email
                    address           : $w.address
                    phone             : $w.phone
                    username          : $w.username
                    referral_code     : $w.referral_code
                    referrer_code_used: $w.referrer_code_used
                    created_at        : $w.created_at
                  }
                }
              }
            }
          }
        }
      }
    }
  
    var $total {
      value = $filtered|count
    }
  
    var $offset {
      value = ($input.page - 1) * $input.per_page
    }
  
    var $paged {
      value = $filtered
        |slice:$offset:$offset + $input.per_page
    }
  
    var $rows {
      value = {
        items      : $paged
        page       : $input.page
        per_page   : $input.per_page
        total_items: $total
        total_pages: ($total / $input.per_page)|ceil
      }
    }
  }

  response = $rows
}