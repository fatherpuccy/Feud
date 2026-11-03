//  Reduce an email to the inbox it actually reaches, so aliases of one inbox
//  count as the same player: lowercased, any "+tag" removed from the local
//  part, and for Gmail the dots removed too (Gmail ignores them) with
//  googlemail.com folded into gmail.com.
//
//  "John.Doe+feud1@GoogleMail.com" -> "johndoe@gmail.com"
function "email/canonicalize" {
  input {
    text email?
  }

  stack {
    var $lower {
      value = (($input.email|first_notnull:"")|to_text)|trim|to_lower
    }

    var $local {
      value = "/@.*$/"|regex_replace:"":$lower
    }

    var $domain {
      value = "/^.*@/"|regex_replace:"":$lower
    }

    // Not an address with exactly one local part and domain: leave it as is.
    conditional {
      if ($local == $lower || $domain == $lower || $local == "") {
        return {
          value = {canonical: $lower, domain: ""}
        }
      }
    }

    var.update $local {
      value = "/[+].*$/"|regex_replace:"":$local
    }

    conditional {
      if ($domain == "gmail.com" || $domain == "googlemail.com") {
        var.update $local {
          value = "/[.]/"|regex_replace:"":$local
        }

        var.update $domain {
          value = "gmail.com"
        }
      }
    }
  }

  response = {canonical: $local ~ "@" ~ $domain, domain: $domain}
  guid = "b5zAU3KPlV8LUv-GPW5oKqS_Kgs"
}
