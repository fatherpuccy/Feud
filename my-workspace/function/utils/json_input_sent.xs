//  Whether an optional json input was actually sent by the caller.
//
//  Xano hands an endpoint an omitted optional json input as an empty value
//  ({}), not null, so a plain `$input.x != null` check reads "the caller left
//  this out" as "set it to empty". That wiped profile pictures, social links
//  and feud lists whenever a save sent some other field (a settings save
//  erased the picture; a picture upload erased the social links).
//
//  Sent means non-empty. Xano can't tell [] from {} (both arrive as the same
//  empty value), so an empty list also reads as not sent: to clear a list on
//  purpose, send a placeholder the field's cleaner drops (feud
//  allowed_countries uses ["*"] for "open everywhere").
function "utils/json_input_sent" {
  input {
    json value?
  }

  stack {
    var $sent {
      value = false
    }

    conditional {
      if ($input.value != null) {
        var $size {
          value = $input.value|count
        }

        conditional {
          if ($size > 0) {
            var.update $sent {
              value = true
            }
          }
        }
      }
    }
  }

  response = {sent: $sent}
  guid = "MX9yJw0zDE1Gtj7UWxoYQWeqbro"
}
