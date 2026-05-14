// Build ZeptoMail email payload (no HTTP call here)
function "utils/send_email" {
  input {
    text to_email filters=trim
    text subject filters=trim
    text html
    text text_body?
  }

  stack {
    // Assert valid case
    precondition ($args.to_email != null && $args.to_email != "") {
      error_type = "inputerror"
      error = "Missing to_email"
    }
  
    var $text_body {
      value = $args.text_body|first_notnull:""
    }
  
    var $email_payload {
      value = {
        from    : { address: $env.ZEPTO_FROM_EMAIL, name: $env.ZEPTO_FROM_NAME }
        to      : [
          { email_address: { address: $args.to_email, name: $args.to_email } }
        ]
        subject : $args.subject
        htmlbody: $args.html
        textbody: $text_body
      }
    }
  }

  response = {ok: true, payload: $email_payload}
  guid = "nw5sAZpWol6WPO4DmqvNWPG9DwM"
}