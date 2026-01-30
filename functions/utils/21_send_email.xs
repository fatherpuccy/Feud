// Send email via Zoho SMTP using env-configured credentials
function "utils/send_email" {
  input {
    text to_email filters=trim
    text subject filters=trim
    text html
    text text_body?
  }

  stack {
    // FIX: precondition condition must be the "valid" case, not the error case
    precondition ($input.to_email != null && $input.to_email != "") {
      error_type = "inputerror"
      error = "Missing to_email"
    }
  
    var $text_body {
      value = $input.text_body|first_notnull:""
    }
  
    // TEMP: Return the composed email payload so the function compiles.
    // Replace this later with a real email step (Xano Send Email block) or Zoho Mail API.
    var $email_payload {
      value = {
        from_name : $env.MAIL_FROM_NAME
        from_email: $env.MAIL_FROM_EMAIL
        to        : $input.to_email
        subject   : $input.subject
        body_html : $input.html
        body_text : $text_body
      }
    }
  }

  response = {ok: true, queued: false, payload: $email_payload}
}