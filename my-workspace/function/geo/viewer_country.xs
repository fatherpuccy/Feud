//   The country of the visitor making this request, from their IP address,
//   as an ISO 3166 alpha-2 code ("QA"). "" when it can't be told: no
//   IPINFO_TOKEN set, the lookup failed, or a private address. Callers treat ""
//   as "show everything", so a lookup outage never hides feuds.
// 
//   Uses IPinfo Lite (free, unlimited, country level). Answers are cached per
//   IP for 7 days in ip_country_cache.
function "geo/viewer_country" {
  input {
    // Defaults to the caller's own address.
    text ip?
  }

  stack {
    var $ip {
      value = (($input.ip|first_notnull:"")|to_text)|trim
    }
  
    // An unset optional text input can arrive as "" rather than null.
    conditional {
      if ($ip == "") {
        var.update $ip {
          value = (($env.$remote_ip|first_notnull:"")|to_text)|trim
        }
      }
    }
  
    var $country {
      value = ""
    }
  
    conditional {
      if ($ip != "") {
        db.query ip_country_cache {
          where = $db.ip_country_cache.ip == $ip
          return = {type: "single"}
        } as $cached
      
        var $fresh_after_ms {
          value = ("now"|to_ms) - (7 * 24 * 3600 * 1000)
        }
      
        var $cached_ms {
          value = 0
        }
      
        conditional {
          if ($cached != null) {
            var.update $cached_ms {
              value = $cached.fetched_at|to_ms
            }
          }
        }
      
        conditional {
          if ($cached != null && $cached_ms > $fresh_after_ms) {
            var.update $country {
              value = ($cached.country|first_notnull:"")|to_text
            }
          }
        
          else {
            var $token {
              value = ($env.IPINFO_TOKEN|first_notnull:"")|to_text
            }
          
            conditional {
              if ($token != "") {
                try_catch {
                  try {
                    api.request {
                      url = "https://api.ipinfo.io/lite/" ~ $ip ~ "?token=" ~ $token
                      method = "GET"
                    } as $lookup
                  
                    var $looked_up {
                      value = (($lookup.response.result.country_code|first_notnull:"")|to_text)|trim
                    }
                  
                    var $code {
                      value = $looked_up|to_upper
                    }
                  
                    var $valid {
                      value = $lookup.response.status == 200 && ($code|strlen) == 2
                    }
                  
                    conditional {
                      if ($valid) {
                        var.update $country {
                          value = $code
                        }
                      
                        conditional {
                          if ($cached != null) {
                            db.edit ip_country_cache {
                              field_name = "id"
                              field_value = $cached.id
                              data = {country: $code, fetched_at: "now"|to_timestamp}
                            } as $_refreshed
                          }
                        
                          else {
                            db.add ip_country_cache {
                              data = {
                                ip        : $ip
                                country   : $code
                                fetched_at: "now"|to_timestamp
                              }
                            } as $_cached
                          }
                        }
                      }
                    }
                  }
                
                  catch {
                    // Lookup unavailable: the country stays unknown.
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  response = {country: $country}
  guid = "u8BQnfAK_X7N_Czl6_uQSqZu_qE"
}