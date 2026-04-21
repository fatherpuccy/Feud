// Queues winner notification emails for async delivery via the email_job processor.
query debug_notify_winners verb=POST {
  api_group = "Email"
  auth = "user"

  input {
    // The ID of the feud to notify winners for.
    int feud_id {
      table = "feud"
    }
  }

  stack {
    // Block this debug endpoint in production
    precondition ($env.ENVIRONMENT != "production") {
      error_type = "accessdenied"
      error = "This endpoint is not available in production."
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    function.run require_seller_auth {
      input = {seller_user_id: $feud.user_id}
    } as $seller_auth
  
    // Enqueue a single async job — the processor calls email/send_notify_winners
    // which handles the per-winner loop internally. Returns immediately.
    db.add email_job {
      data = {
        type   : "send_notify_winners"
        payload: {feud_id: $input.feud_id}
        status : "pending"
      }
    } as $job
  }

  response = {
    ok     : true
    feud_id: $input.feud_id
    job_id : $job.id
    message: "Winner notification job queued. Emails will be delivered within 60 seconds."
  }

  tags = ["email", "feud"]
  guid = "aUZVr58vF2oCumkoHg_9rUDzZ84"
}