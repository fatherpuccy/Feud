// Send a message to the seller of a feud
query "feud/{feud_id}/message" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = false

  input {
    path {
      int feud_id
    }
    body {
      text from_email filters=trim|min:1
      text subject filters=trim|min:1
      text message filters=trim|min:1
    }
  }

  stack {
    response = fn.feud.send_message {
      feud_id: $input.path.feud_id
      from_email: $input.body.from_email
      subject: $input.body.subject
      message: $input.body.message
    }
  }
}
