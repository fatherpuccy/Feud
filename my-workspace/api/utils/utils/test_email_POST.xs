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
  
    // Build ZeptoMail payload
    var $payload {
      value = {
        from    : { address: $env.ZEPTO_FROM_EMAIL, name: $env.ZEPTO_FROM_NAME }
        to      : [
          { email_address: { address: $input.to_email, name: $input.to_email } }
        ]
        subject : "FEUD ZeptoMail test ✅"
        htmlbody: "<p>If you received this, ZeptoMail from Xano works ✅</p>"
        textbody: "If you received this, ZeptoMail from Xano works ✅"
      }
    }
  
    // Send email via ZeptoMail API
    api.request {
      url = "https://api.zeptomail.ca/v1.1/email"
      method = "POST"
      params = $payload
      headers = []
        |push:"Authorization: " ~ $env.ZEPTO_API_KEY
        |push:"Content-Type: application/json"
        |push:"Accept: application/json"
    } as $api1
  
    // Assert success (2xx). Don't reference unknown body paths yet.
    precondition ($api1.response.status >= 200 && $api1.response.status < 300) {
      error_type = "inputerror"
      error = "ZeptoMail send failed: " ~ ($api1|json_encode)
    }
  }

  response = {ok: true, api: $api1}
  tags = ["utils", "email", "zeptomail"]
  guid = "QdefslSADqLSqn7GAdj9DNUBGOI"
}