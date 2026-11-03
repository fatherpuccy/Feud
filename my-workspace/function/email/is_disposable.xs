//  Whether an email domain belongs to a throwaway inbox service. Those hand
//  out working addresses instantly with no sign-up, so they are the cheapest
//  way to fake players for referral rewards. Matches the domain exactly.
//
//  Covers the widely used services, not every one in existence; add to the
//  list as new ones turn up in registrations.
function "email/is_disposable" {
  input {
    text domain?
  }

  stack {
    var $domain {
      value = (($input.domain|first_notnull:"")|to_text)|trim|to_lower
    }

    var $blocked {
      value = [
        "mailinator.com"
        "mailinator.net"
        "guerrillamail.com"
        "guerrillamail.net"
        "guerrillamail.org"
        "guerrillamailblock.com"
        "sharklasers.com"
        "grr.la"
        "pokemail.net"
        "spam4.me"
        "10minutemail.com"
        "10minutemail.net"
        "temp-mail.org"
        "temp-mail.io"
        "tempmail.com"
        "tempmail.net"
        "tempmail.dev"
        "tempmailo.com"
        "tempr.email"
        "throwawaymail.com"
        "yopmail.com"
        "yopmail.net"
        "yopmail.fr"
        "trashmail.com"
        "trashmail.de"
        "getnada.com"
        "nada.email"
        "dispostable.com"
        "maildrop.cc"
        "mailnesia.com"
        "mintemail.com"
        "mohmal.com"
        "emailondeck.com"
        "fakeinbox.com"
        "fakemail.net"
        "mailcatch.com"
        "mytemp.email"
        "tempinbox.com"
        "burnermail.io"
        "spamgourmet.com"
        "mailpoof.com"
        "moakt.com"
        "tmail.ws"
        "tmpmail.org"
        "tmpmail.net"
        "luxusmail.org"
        "emailfake.com"
        "inboxkitten.com"
        "dropmail.me"
        "harakirimail.com"
        "1secmail.com"
        "1secmail.net"
        "1secmail.org"
        "linshiyouxiang.net"
        "cs.email"
        "byom.de"
        "33mail.com"
      ]
    }

    var $is_blocked {
      value = false
    }

    foreach ($blocked) {
      each as $entry {
        conditional {
          if ($entry == $domain) {
            var.update $is_blocked {
              value = true
            }
          }
        }
      }
    }
  }

  response = {disposable: $is_blocked}
  guid = "4yq9Fu1Rw4ROLSsiw5qv3guNG-Q"
}
