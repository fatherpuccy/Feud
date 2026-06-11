// Polls the email_job table every minute and dispatches pending jobs
// to the appropriate email function. Marks each job sent or failed.
// Limit: 50 jobs per run to stay within execution time budgets.
task process_email_queue {
  stack {
    db.query email_job {
      where = $db.email_job.status == "pending"
      sort = {email_job.created_at: "asc"}
      return = {type: "list", paging: {page: 1, per_page: 50}}
    } as $jobs
  
    foreach ($jobs) {
      each as $job {
        // Claim the job to prevent duplicate processing on concurrent runs
        db.edit email_job {
          field_name = "id"
          field_value = $job.id
          data = {status: "processing"}
        } as $__
      
        try_catch {
          try {
            conditional {
              if ($job.type == "send_seller_winner_selected") {
                function.run "email/send_seller_winner_selected" {
                  input = {feud_id: $job.payload.feud_id}
                } as $__
              }
            
              elseif ($job.type == "send_seller_winner_selected_free") {
                function.run "email/send_seller_winner_selected_free" {
                  input = {feud_id: $job.payload.feud_id}
                } as $__
              }
            
              elseif ($job.type == "send_notify_winners") {
                function.run "email/send_notify_winners" {
                  input = {feud_id: $job.payload.feud_id}
                } as $__
              }
            
              elseif ($job.type == "send_shipping_notification") {
                function.run "email/send_shipping_notification" {
                  input = {feud_order_id: $job.payload.feud_order_id}
                } as $__
              }
            }
          
            db.edit email_job {
              field_name = "id"
              field_value = $job.id
              data = {status: "sent", processed_at: "now"|to_timestamp}
            } as $__
          }
        
          catch {
            db.edit email_job {
              field_name = "id"
              field_value = $job.id
              data = {
                status      : "failed"
                processed_at: "now"|to_timestamp
                attempts    : ($job.attempts + 1)
                error       : $error.message|first_notnull:($error.result|json_encode)|first_notnull:"unknown error"
              }
            } as $__
          }
        }
      }
    }
  }

  schedule = [{starts_on: 2026-03-26 00:01:00+0000, freq: 60}]
  tags = ["email", "queue", "maintenance"]
}