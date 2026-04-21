// Nightly cleanup: removes rate_limit_log rows older than 1 hour
// to keep the table small and queries fast.
task cleanup_rate_limit_log {
  stack {
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $cutoff_ms {
      value = $now_ms - (3600 * 1000)
    }
  
    var $cutoff_ts {
      value = $cutoff_ms|to_timestamp
    }
  
    db.query rate_limit_log {
      where = $db.rate_limit_log.created_at < $cutoff_ts
      return = {type: "list"}
    } as $old_entries
  
    foreach ($old_entries) {
      each as $entry {
        db.del rate_limit_log {
          field_name = "id"
          field_value = $entry.id
        }
      }
    }
  }

  schedule = [{starts_on: 2026-04-01 03:00:00+0000, freq: 1440}]
  tags = ["maintenance"]
  guid = "NhsDLXhB04alhW2msusMgsEjZfM"
}