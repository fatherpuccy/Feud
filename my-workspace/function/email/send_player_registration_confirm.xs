// Sends a styled HTML registration confirmation email to a newly registered
// feud player via Resend. Email failure is non-fatal — callers should wrap
// this in a try_catch so a delivery error never blocks registration.
function "email/send_player_registration_confirm" {
  input {
    text player_name
    text player_email
    text feud_title
  }

  stack {
    // ── HTML segments assembled and concatenated at the end ──────────────
  
    var $html_head {
      value = "<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1.0'><title>Registration Confirmed</title></head>"
    }
  
    var $html_wrapper_open {
      value = "<body style='margin:0;padding:0;background-color:#F5F5F0;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;'><table width='100%' cellpadding='0' cellspacing='0' style='background-color:#F5F5F0;padding:40px 20px;'><tr><td align='center'><table width='600' cellpadding='0' cellspacing='0' style='max-width:600px;width:100%;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.06);'>"
    }
  
    var $html_brand_header {
      value = "<tr><td style='background-color:#F97316;padding:32px 40px;text-align:center;'><h1 style='margin:0;color:#ffffff;font-size:30px;font-weight:800;letter-spacing:-0.5px;'>FEUD</h1><p style='margin:8px 0 0;color:rgba(255,255,255,0.88);font-size:14px;font-weight:500;'>Don&#39;t Pay for it, Play for it!</p></td></tr>"
    }
  
    var $html_body_open {
      value = "<tr><td style='padding:40px;'>"
    }
  
    var $html_greeting {
      value = "<h2 style='margin:0 0 6px;color:#1f2430;font-size:22px;font-weight:700;'>You&#39;re registered, " ~ $input.player_name ~ "!</h2><p style='margin:0 0 28px;color:#6b7280;font-size:15px;line-height:1.5;'>Your spot in the <strong style='color:#1f2430;'>" ~ $input.feud_title ~ "</strong> Feud is confirmed. Here&#39;s everything you need before you play.</p><hr style='border:none;border-top:1px solid #e5e7eb;margin:0 0 28px;'>"
    }
  
    var $html_how_it_works {
      value = "<h3 style='margin:0 0 16px;color:#F97316;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;'>How it works</h3><p style='margin:0 0 14px;color:#374151;font-size:15px;line-height:1.65;'>Play the game as many times as you want before the countdown ends &#8212; it&#39;s completely free, and every completed run counts: your most recent time is your leaderboard time, so a slower run can move you down. When the timer reaches zero, the player holding the fastest leaderboard time wins the prize. There&#39;s no entry fee, no purchase, and no random draw: the winner is simply the most skilled player.</p><p style='margin:0 0 14px;color:#374151;font-size:15px;line-height:1.65;'>If you hold the fastest leaderboard time when the feud ends, your registration details are shared with the host so they can arrange delivery of the prize. The host is the only person who receives this information, and only if you win.</p><p style='margin:0 0 32px;color:#374151;font-size:15px;line-height:1.65;'>Your personal information is kept only for as long as it&#39;s needed to run this Feud and arrange delivery, and is automatically deleted afterwards. See our <a href='https://feuds.ca/privacy' style='color:#F97316;text-decoration:none;font-weight:600;'>Privacy Policy</a> for full details.</p><hr style='border:none;border-top:1px solid #e5e7eb;margin:0 0 28px;'>"
    }
  
    var $html_articles {
      value = "<h3 style='margin:0 0 16px;color:#F97316;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;'>Get ahead of the competition</h3><table width='100%' cellpadding='0' cellspacing='0'><tr><td style='padding:0 0 10px;'><a href='https://feuds.ca/blog/how-to-win-your-first-feud' style='display:block;padding:14px 16px;background:#FFF7ED;border-left:3px solid #F97316;border-radius:4px;text-decoration:none;'><span style='display:block;color:#1f2430;font-size:14px;font-weight:600;margin-bottom:3px;'>How to win your first feud</span><span style='color:#6b7280;font-size:13px;'>A beginner&#39;s guide to skill-based giveaways</span></a></td></tr><tr><td style='padding:0 0 10px;'><a href='https://feuds.ca/blog/fair-play-valid-attempts' style='display:block;padding:14px 16px;background:#FFF7ED;border-left:3px solid #F97316;border-radius:4px;text-decoration:none;'><span style='display:block;color:#1f2430;font-size:14px;font-weight:600;margin-bottom:3px;'>Fair play on Feud</span><span style='color:#6b7280;font-size:13px;'>What counts as a valid attempt (and what gets you flagged)</span></a></td></tr><tr><td><a href='https://feuds.ca/blog/reading-the-leaderboard' style='display:block;padding:14px 16px;background:#FFF7ED;border-left:3px solid #F97316;border-radius:4px;text-decoration:none;'><span style='display:block;color:#1f2430;font-size:14px;font-weight:600;margin-bottom:3px;'>Reading a leaderboard</span><span style='color:#6b7280;font-size:13px;'>How your latest run decides winners</span></a></td></tr></table>"
    }
  
    var $html_body_close {
      value = "</td></tr>"
    }
  
    var $html_email_footer {
      value = "<tr><td style='background-color:#F9FAFB;padding:24px 40px;border-top:1px solid #e5e7eb;text-align:center;'><p style='margin:0 0 6px;color:#9ca3af;font-size:13px;'>Good luck &#8212; may the best time win.</p><a href='https://feuds.ca' style='color:#F97316;font-size:13px;font-weight:600;text-decoration:none;'>feuds.ca</a></td></tr>"
    }
  
    var $html_wrapper_close {
      value = "</table></td></tr></table></body></html>"
    }
  
    var $html {
      value = $html_head ~ $html_wrapper_open ~ $html_brand_header ~ $html_body_open ~ $html_greeting ~ $html_how_it_works ~ $html_articles ~ $html_body_close ~ $html_email_footer ~ $html_wrapper_close
    }
  
    var $text {
      value = "Hi " ~ $input.player_name ~ ",\n\nYou're registered for the " ~ $input.feud_title ~ " Feud!\n\nYour spot is confirmed. Here's everything you need before you play.\n\n----\nHOW IT WORKS\n----\n\nPlay the game as many times as you want before the countdown ends — it's completely free, and every completed run counts: your most recent time is your leaderboard time, so a slower run can move you down. When the timer reaches zero, the player holding the fastest leaderboard time wins the prize. There's no entry fee, no purchase, and no random draw: the winner is simply the most skilled player.\n\nIf you hold the fastest leaderboard time when the feud ends, your registration details are shared with the host so they can arrange delivery of the prize. The host is the only person who receives this information, and only if you win.\n\nYour personal information is kept only for as long as it's needed to run this Feud and arrange delivery, and is automatically deleted afterwards.\n\n----\nGET AHEAD OF THE COMPETITION\n----\n\n- How to win your first feud: https://feuds.ca/blog/how-to-win-your-first-feud\n- Fair play on Feud: https://feuds.ca/blog/fair-play-valid-attempts\n- Reading a leaderboard: https://feuds.ca/blog/reading-the-leaderboard\n\nGood luck — may the best time win.\nThe Feud Team\nhttps://feuds.ca"
    }
  
    try_catch {
      try {
        api.request {
          url = "https://api.resend.com/emails"
          method = "POST"
          params = {
            from   : "Feud <no-reply@feuds.ca>"
            to     : [$input.player_email]
            subject: "You're registered for the " ~ $input.feud_title ~ " Feud!"
            html   : $html
            text   : $text
          }
        
          headers = []
            |push:"Authorization: Bearer " ~ $env.RESEND_API_KEY
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $resp
      }
    
      catch {
        // Delivery failure is intentionally swallowed — the caller already
        // completed registration successfully before calling this function.
      }
    }
  }

  response = {ok: true}
  guid = "mK9pXv2nRwLsQtA7cBhYfZeJdN3"
}