// List winners for feuds owned by the logged-in seller
query "feud/my_winners" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    var $page {
      value = ($input.page|to_int) ?? 1
    }
  
    var $per_page {
      value = ($input.per_page|to_int) ?? 25
    }
  
    var $per_page {
      value = $per_page < 1 ? 1 : ($per_page > 100 ? 100 : $per_page)
    }
  
    db.query winner {
      sort = {winner.created_at: "desc"}
      return = {type: "list"}
    } as $all
  
    var $filtered {
      value = []
    }
  
    foreach ($all) {
      each as $w {
        var $fid {
          value = $w.feud_id_int|to_int
        }
      
        conditional {
          if ($fid != null) {
            db.get feud {
              field_name = "id"
              field_value = $fid
            } as $f
          
            conditional {
              if ($f != null && $f.user_id == $auth.id && ($f.status == "completed" || $f.status == "disputed")) {
                array.push $filtered {
                  value = {
                    feud_id    : $fid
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
                      referral_code     : $w.referral_code
                      referrer_code_used: $w.referrer_code_used
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    var $total_items {
      value = $filtered|count
    }
  
    var $offset {
      value = ($page - 1) * $per_page
    }
  
    var $items {
      value = $filtered
        |slice:$offset:$offset + $per_page
    }
  
    var $total_pages {
      value = ($total_items == 0) ? 0 : (((($total_items - 1) / $per_page)|floor) + 1)
    }
  
    var $rows {
      value = {
        items      : $items
        page       : $page
        per_page   : $per_page
        total_items: $total_items
        total_pages: $total_pages
      }
    }
  }

  response = $rows
}