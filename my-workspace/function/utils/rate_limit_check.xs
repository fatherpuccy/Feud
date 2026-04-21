// Sliding-window rate limit check.
// Counts requests matching 'key' in the last window_seconds.
// Throws "toomanyrequests" if count >= max_requests; otherwise records the current request.
// Call as the first statement in any endpoint stack that needs rate limiting.
function "utils/rate_limit_check" {
  input {
    text key
    int max_requests
    int window_seconds
  }

  stack {
    var $neg_window {
      value = 0 - $input.window_seconds
    }
  
    var $cutoff_ts {
      value = "now"
        |to_timestamp
        |add_secs_to_timestamp:$neg_window
    }
  
    db.query rate_limit_log {
      where = $db.rate_limit_log.rl_key == $input.key && $db.rate_limit_log.created_at >= $cutoff_ts
      return = {type: "count"}
    } as $rl_count
  
    precondition ($rl_count < $input.max_requests) {
      error_type = "toomanyrequests"
      error = "Rate limit exceeded. Please try again later."
    }
  
    db.add rate_limit_log {
      data = {rl_key: $input.key}
    } as $rl_entry
  }

  response = null
  guid = "CKIhLJIzlg56RwW9fYKbofLS1wY"
}