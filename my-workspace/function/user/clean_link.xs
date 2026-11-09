//  Cleans one social media link a host enters: spaces removed, https://
//  added when no http(s) scheme was typed ("instagram.com/me" works), and at
//  most 300 characters. "" stays "" (no link).
function "user/clean_link" {
  input {
    text url?
  }

  stack {
    var $trimmed {
      value = (($input.url|first_notnull:"")|to_text)|trim
    }

    var $link {
      value = "/[[:space:]]+/"|regex_replace:"":$trimmed
    }

    var $without_scheme {
      value = "#^https?://#i"|regex_replace:"":$link
    }

    conditional {
      if ($link != "" && $without_scheme == $link) {
        var.update $link {
          value = "https://" ~ $link
        }
      }
    }

    conditional {
      if (($link|strlen) > 300) {
        var.update $link {
          value = $link|substr:0:300
        }
      }
    }
  }

  response = {url: $link}
  guid = "Tu1UQbVR1t-9vDSsUhTXdCOuQ-s"
}
