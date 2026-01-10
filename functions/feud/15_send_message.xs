// Send a message to the seller for a given feud
function "feud/send_message" {
  input {
    int feud_id
    text from_email filters=trim|min:1
    text subject filters=trim|min:1
    text message filters=trim|min:1
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }

    db.get user {
      field_name = "id"
      field_value = $feud.seller_user_id
    } as $seller

    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found"
    }

    // Attempt to send an email to the seller
    email.send {
      to = $seller.email ?: $seller.username
      subject = "Question about \"" + $feud.title + "\": " + $input.subject
      body = "From: " + $input.from_email + "\n\n" + $input.message
      reply_to = $input.from_email
    }
  }

  response = {ok: true}
}
