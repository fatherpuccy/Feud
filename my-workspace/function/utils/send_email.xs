// Build Resend email payload (no HTTP call here)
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

    var $from_address {
      value = $env.ZEPTO_FROM_NAME ~ " <" ~ $env.ZEPTO_FROM_EMAIL ~ ">"
    }
  
    var $email_payload {
      value = {
        from   : $from_address
        to     : [$args.to_email]
        subject: $args.subject
        html   : $args.html
        text   : $text_body
      }
    }
  }

  response = {ok: true, payload: $email_payload}
  guid = "nw5sAZpWol6WPO4DmqvNWPG9DwM"
}