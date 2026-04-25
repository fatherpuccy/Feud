// Return full api response to avoid "Unable to locate var" errors
query "utils/test_email" verb=POST {
  api_group = "Utils"
  auth = "user"

  input {
    text to_email filters=trim
  }

  stack {
    // Block this debug endpoint in production
    precondition ($env.ENVIRONMENT != "production") {
      error_type = "accessdenied"
      error = "This endpoint is not available in production."
    }
  
    // Validate input (assert valid case)
    precondition ($input.to_email != null && $input.to_email != "") {
      error_type = "inputerror"
      error = "Missing to_email"
    }
  
    // Build Resend payload
    var $from_address {
      value = $env.ZEPTO_FROM_NAME ~ " <" ~ $env.ZEPTO_FROM_EMAIL ~ ">"
    }

    var $payload {
      value = {
        from   : $from_address
        to     : [$input.to_email]
        subject: "FEUD Resend test ✅"
        html   : "<p>If you received this, Resend from Xano works ✅</p>"
        text   : "If you received this, Resend from Xano works ✅"
      }
    }
  
    // Send email via Resend API
    api.request {
      url = "https://api.resend.com/emails"
      method = "POST"
      params = $payload
      headers = []
        |push:"Authorization: Bearer " ~ $env.RESEND_API_KEY
        |push:"Content-Type: application/json"
        |push:"Accept: application/json"
    } as $api1
  
    // Assert success (2xx). Don't reference unknown body paths yet.
    precondition ($api1.response.status >= 200 && $api1.response.status < 300) {
      error_type = "inputerror"
      error = "Resend send failed: " ~ ($api1|json_encode)
    }
  }

  response = {ok: true, api: $api1}
  tags = ["utils", "email", "resend"]
  guid = "QdefslSADqLSqn7GAdj9DNUBGOI"
}