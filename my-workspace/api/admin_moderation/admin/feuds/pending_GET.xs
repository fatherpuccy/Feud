// List feuds pending moderation review
query "admin/feuds/pending" verb=GET {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    db.query feud {
      where = $db.feud.moderation_status == "pending_review" || $db.feud.moderation_status == null
      sort = {feud.created_at: "desc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $feuds
  
    var $rows {
      value = $feuds
    }
  
    var $items {
      value = []
    }
  
    foreach ($feuds.items ?? []) {
      each as $f {
        var $public_url {
          value = ($env.FRONTEND_BASE_URL|first_notnull:"") ~ "/feud/" ~ ($f.slug|first_notnull:"")
        }
      
        array.push $items {
          value = {
            feud_id       : $f.id
            title         : $f.title
            slug          : $f.slug
            created_at    : $f.created_at
            seller_user_id: $f.user_id
            public_url    : $public_url
          }
        }
      }
    }
  
    var.update $rows {
      value = $rows|set:"items":$items
    }
  
    var $out {
      value = {success: true, data: $rows, error: null}
    }
  }

  response = $out
  guid = "TfctxV5i3hNzUiT0I-lYALiz5Bw"
}