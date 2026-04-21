// Admin dispute listing
query "admin/disputes" verb=GET {
  api_group = "admin_dispute"
  auth = "feud_admin"

  input {
    enum status? {
      values = [
        "open"
        "under_review"
        "platform_takeover_pending"
        "resolved_refund"
        "resolved_release"
        "resolved_platform_takeover"
      ]
    }
  
    int feud_id?
    int seller_user_id?
    text search? filters=trim
    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    // Validate optional numeric filters (precondition is inverted in this workspace)
    precondition ($input.feud_id == null || $input.feud_id >= 1) {
      error_type = "inputerror"
      error = "feud_id must be >= 1"
    }
  
    precondition ($input.seller_user_id == null || $input.seller_user_id >= 1) {
      error_type = "inputerror"
      error = "seller_user_id must be >= 1"
    }
  
    var $disputes {
      value = null
    }
  
    conditional {
      if ($input.status != null) {
        db.query feud_dispute {
          where = $db.feud_dispute.status == $input.status && $db.feud_dispute.feud_id ==? $input.feud_id
          sort = {feud_dispute.created_at: "desc"}
          return = {
            type  : "list"
            paging: {
              page    : $input.page
              per_page: $input.per_page
              totals  : true
            }
          }
        } as $disputes
      }
    
      else {
        db.query feud_dispute {
          where = ($db.feud_dispute.status == "open" || $db.feud_dispute.status == "under_review") && $db.feud_dispute.feud_id ==? $input.feud_id
          sort = {feud_dispute.created_at: "desc"}
          return = {
            type  : "list"
            paging: {
              page    : $input.page
              per_page: $input.per_page
              totals  : true
            }
          }
        } as $disputes
      }
    }
  
    var $items {
      value = []
    }
  
    var $search_text {
      value = $input.search
    }
  
    foreach ($disputes.items ?? []) {
      each as $d {
        // Load feud, seller, winner, and order
        db.get feud {
          field_name = "id"
          field_value = $d.feud_id
        } as $feud
      
        conditional {
          if ($feud == null) {
            var $feud {
              value = {}
            }
          }
        }
      
        db.get user {
          field_name = "id"
          field_value = $feud.user_id
        } as $seller
      
        conditional {
          if ($seller == null) {
            var $seller {
              value = {}
            }
          }
        }
      
        db.get feud_player {
          field_name = "id"
          field_value = $d.winner_feud_player_id
        } as $winner
      
        conditional {
          if ($winner == null) {
            var $winner {
              value = {}
            }
          }
        }
      
        db.query feud_order {
          where = $db.feud_order.feud_id == $d.feud_id
          return = {type: "single"}
        } as $order
      
        conditional {
          if ($order == null) {
            var $order {
              value = {}
            }
          }
        }
      
        var $include {
          value = true
        }
      
        // Filter by seller_user_id if provided
        conditional {
          if ($input.seller_user_id != null && $feud.user_id != $input.seller_user_id) {
            var.update $include {
              value = false
            }
          }
        }
      
        // Search filter (feud title, seller email, winner email)
        conditional {
          if ($search_text != null && $search_text != "") {
            var $title_text {
              value = $feud.title|first_notnull:""
            }
          
            var $seller_email_text {
              value = $seller.email|first_notnull:""
            }
          
            var $winner_email_text {
              value = $winner.email|first_notnull:""
            }
          
            var $match_title {
              value = $title_text|contains:$search_text
            }
          
            var $match_seller {
              value = $seller_email_text|contains:$search_text
            }
          
            var $match_winner {
              value = $winner_email_text|contains:$search_text
            }
          
            conditional {
              if (($match_title || $match_seller || $match_winner) == false) {
                var.update $include {
                  value = false
                }
              }
            }
          }
        }
      
        conditional {
          if ($include) {
            array.push $items {
              value = ```
                {
                  dispute: {
                    id                  : $d.id
                    created_at          : $d.created_at
                    status              : $d.status
                    dispute_nature      : $d.dispute_nature
                    description         : $d.description
                    item_picture        : $d.item_picture
                    feud_id             : $d.feud_id
                    winner_feud_player_id: $d.winner_feud_player_id
                  }
                  feud   : {
                    id            : $feud.id
                    title         : $feud.title
                    description   : $feud.description
                    slug          : $feud.slug
                    seller_user_id: $feud.user_id
                    item_media    : $feud.item_media
                    item_specifics: $feud.item_specifics
                    total_fund    : $feud.revenue_amount|first_notnull:0
                    total_fund_currency: $feud.revenue_currency|first_notnull:$feud.entry_fee_currency
                  }
                  seller : {
                    id        : $seller.id
                    email     : $seller.email
                    phone     : $seller.phone
                    first_name: $seller.first_name
                  }
                  winner : {
                    id       : $winner.id
                    full_name: $winner.full_name
                    email    : $winner.email
                    phone    : $winner.phone
                    address  : $winner.address
                    username : $winner.username
                  }
                  order  : {
                    id                  : $order.id
                    status              : $order.status
                    payout_status       : $order.payout_status
                    carrier             : $order.carrier
                    tracking_number     : $order.tracking_number
                    tracking_submitted_at: $order.tracking_submitted_at
                    confirmed_at         : $order.confirmed_at
                    dispute_opened_at    : $order.dispute_opened_at
                  }
                }
                ```
            }
          }
        }
      }
    }
  
    var $out {
      value = {
        ok      : true
        page    : $input.page
        per_page: $input.per_page
        total   : $disputes.total|first_notnull:null
        items   : $items
      }
    }
  }

  response = $out
  tags = ["admin", "disputes"]
  guid = "q00MZoEfhFaD5mMGGXwjqyS606g"
}