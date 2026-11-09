// Marketplace section rows endpoint
query "feuds/marketplace/sections" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    text country? filters=trim
  }

  stack {
    var $now_ms {
      value = "now"|to_timestamp|to_ms
    }
  
    db.query feud {
      where = $db.feud.status == "active" && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.end_time != null && $db.feud.is_private != true
      sort = {feud.end_time: "asc"}
      return = {type: "list", paging: {page: 1, per_page: 120}}
    } as $ending_source
  
    db.query feud {
      where = $db.feud.status == "active" && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
      sort = {feud.created_at: "desc"}
      return = {type: "list", paging: {page: 1, per_page: 40}}
    } as $new_source
  
    db.query feud {
      where = $db.feud.status == "active" && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
      sort = {feud.players_count: "desc"}
      return = {type: "list", paging: {page: 1, per_page: 40}}
    } as $competitive_source
  
    db.query feud {
      where = $db.feud.status == "active" && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
      sort = {feud.entry_fee_amount: "desc"}
      return = {type: "list", paging: {page: 1, per_page: 40}}
    } as $value_source
  
    db.query feud {
      where = $db.feud.status == "active" && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
      sort = {feud.entry_fee_amount: "asc"}
      return = {type: "list", paging: {page: 1, per_page: 40}}
    } as $low_cost_source
  
    db.query game_library {
      where = $db.game_library.status == "active"
      sort = {game_library.title: "asc"}
      return = {type: "list", paging: {page: 1, per_page: 5}}
    } as $game_groups
  
    // Feuds closed to the visitor's country are left out of every section.
    function.run "geo/viewer_country" as $viewer
    var $ending_source_list {
      value = $ending_source.items ?? []
    }
    
    function.run "geo/filter_visible_feuds" {
      input = {feuds: $ending_source_list, country: $viewer.country}
    } as $ending_visible
  
    var $new_source_list {
      value = $new_source.items ?? []
    }
    
    function.run "geo/filter_visible_feuds" {
      input = {feuds: $new_source_list, country: $viewer.country}
    } as $new_visible
  
    var $competitive_source_list {
      value = $competitive_source.items ?? []
    }
    
    function.run "geo/filter_visible_feuds" {
      input = {feuds: $competitive_source_list, country: $viewer.country}
    } as $competitive_visible
  
    var $value_source_list {
      value = $value_source.items ?? []
    }
    
    function.run "geo/filter_visible_feuds" {
      input = {feuds: $value_source_list, country: $viewer.country}
    } as $value_visible
  
    var $low_cost_source_list {
      value = $low_cost_source.items ?? []
    }
    
    function.run "geo/filter_visible_feuds" {
      input = {feuds: $low_cost_source_list, country: $viewer.country}
    } as $low_cost_visible
  
    var $ending_soon {
      value = []
    }
  
    var $newly_created {
      value = []
    }
  
    var $most_competitive {
      value = []
    }
  
    var $high_value {
      value = []
    }
  
    var $low_buy_attempt_cost {
      value = []
    }
  
    var $by_game_type {
      value = []
    }
  
    var $ships_from_user_country {
      value = []
    }
  
    foreach ($ending_visible) {
      each as $f {
        conditional {
          if (($ending_soon|count) < 20) {
            function.run "feud/build_marketplace_item" {
              input = {feud: $f}
            } as $item
          
            var $end_ms {
              value = null
            }
          
            try_catch {
              try {
                conditional {
                  if ($item.end_time != null && $item.end_time != "") {
                    var.update $end_ms {
                      value = $item.end_time|to_ms
                    }
                  }
                }
              }
            
              catch {
                var.update $end_ms {
                  value = null
                }
              }
            }
          
            var $time_left {
              value = 0
            }
          
            conditional {
              if ($end_ms != null) {
                var.update $time_left {
                  value = $end_ms - $now_ms
                }
              }
            }
          
            conditional {
              if ($item.status == "active" && $time_left > 0 && $time_left <= 86400000) {
                array.push $ending_soon {
                  value = $item
                }
              }
            }
          }
        }
      }
    }
  
    foreach ($new_visible) {
      each as $f {
        conditional {
          if (($newly_created|count) < 20 && ($f.end_time == null || ($f.end_time|to_ms) > $now_ms)) {
            function.run "feud/build_marketplace_item" {
              input = {feud: $f}
            } as $item
          
            array.push $newly_created {
              value = $item
            }
          }
        }
      }
    }
  
    foreach ($competitive_visible) {
      each as $f {
        conditional {
          if (($most_competitive|count) < 20 && ($f.end_time == null || ($f.end_time|to_ms) > $now_ms)) {
            function.run "feud/build_marketplace_item" {
              input = {feud: $f}
            } as $item
          
            array.push $most_competitive {
              value = $item
            }
          }
        }
      }
    }
  
    foreach ($value_visible) {
      each as $f {
        conditional {
          if (($high_value|count) < 20 && ($f.end_time == null || ($f.end_time|to_ms) > $now_ms)) {
            function.run "feud/build_marketplace_item" {
              input = {feud: $f}
            } as $item
          
            array.push $high_value {
              value = $item
            }
          }
        }
      }
    }
  
    foreach ($low_cost_visible) {
      each as $f {
        conditional {
          if (($low_buy_attempt_cost|count) < 20 && ($f.end_time == null || ($f.end_time|to_ms) > $now_ms)) {
            function.run "feud/build_marketplace_item" {
              input = {feud: $f}
            } as $item
          
            array.push $low_buy_attempt_cost {
              value = $item
            }
          }
        }
      }
    }
  
    foreach ($game_groups.items ?? []) {
      each as $g {
        db.query feud {
          where = $db.feud.status == "active" && $db.feud.game_id == $g.id && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
          sort = {feud.created_at: "desc"}
          return = {type: "list", paging: {page: 1, per_page: 10}}
        } as $game_feuds
      
        var $game_items {
          value = []
        }
      
        var $game_feuds_list {
          value = $game_feuds.items ?? []
        }
        
        function.run "geo/filter_visible_feuds" {
          input = {feuds: $game_feuds_list, country: $viewer.country}
        } as $game_visible
      
        foreach ($game_visible) {
          each as $gf {
            conditional {
              if ($gf.end_time == null || ($gf.end_time|to_ms) > $now_ms) {
                function.run "feud/build_marketplace_item" {
                  input = {feud: $gf}
                } as $game_item
              
                array.push $game_items {
                  value = $game_item
                }
              }
            }
          }
        }
      
        conditional {
          if (($game_items|count) > 0) {
            array.push $by_game_type {
              value = {game_type: $g.title, items: $game_items}
            }
          }
        }
      }
    }
  
    conditional {
      if ($input.country != null && $input.country != "") {
        foreach ($ending_visible) {
          each as $f {
            conditional {
              if (($ships_from_user_country|count) < 20 && ($f.end_time == null || ($f.end_time|to_ms) > $now_ms)) {
                function.run "feud/build_marketplace_item" {
                  input = {feud: $f}
                } as $item
              
                conditional {
                  if ($item.ships_from_country != null && ($item.ships_from_country|contains:$input.country)) {
                    array.push $ships_from_user_country {
                      value = $item
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    var $sections_response {
      value = {
        ending_soon            : $ending_soon
        newly_created          : $newly_created
        most_competitive       : $most_competitive
        high_value             : $high_value
        low_buy_attempt_cost   : $low_buy_attempt_cost
        by_game_type           : $by_game_type
        ships_from_user_country: $ships_from_user_country
      }
    }
  }

  response = $sections_response
  tags = ["marketplace"]
  cache = {
    ttl       : 60
    input     : true
    auth      : false
    datasource: false
    ip        : true
    headers   : []
    env       : []
  }

  guid = "f0wvopR9fcqDboGXfLGEQy0EhwE"
}