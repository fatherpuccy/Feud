// File a bug report from the "Report a bug" link in the site footer. Public:
// no login needed. Lands in the admin panel's Bug Reports page.
query bug_report verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    // What happened, what was expected, how to reproduce it.
    text description filters=trim|max:5000
  
    // Optional, so the team can follow up.
    text contact_email? filters=trim|lower|max:200
  
    // Filled in by the page, not the visitor.
    text page_url? filters=trim|max:1000
  
    text user_agent? filters=trim|max:500
    text viewport? filters=trim|max:50
  
    // Honeypot: hidden field that must stay empty. Bots that fill it are rejected.
    text website? filters=trim
  }

  stack {
    precondition (($input.website|first_notnull:""|strlen) == 0) {
      error_type = "inputerror"
      error = "Invalid submission."
    }
  
    precondition (($input.description|first_notnull:""|strlen) >= 10) {
      error_type = "inputerror"
      error = "Please describe the bug in a few words (at least 10 characters)."
    }
  
    var $email {
      value = ($input.contact_email|first_notnull:"")|trim
    }
  
    // Checked in steps: a filter chain inside an || expression has silently
    // evaluated false in this workspace before.
    var $email_ok {
      value = true
    }
  
    conditional {
      if ($email != "") {
        var $has_at {
          value = $email|contains:"@"
        }
      
        var.update $email_ok {
          value = $has_at
        }
      }
    }
  
    precondition ($email_ok) {
      error_type = "inputerror"
      error = "That email address doesn't look right."
    }
  
    // Five reports an hour per visitor is plenty for real reports and stops floods.
    var $ip {
      value = ($env.$remote_ip|first_notnull:"")|to_text
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "bug_report_ip:" ~ ($ip|first_notempty:"unknown")
        max_requests  : 5
        window_seconds: 3600
      }
    } as $rate_check
  
    db.add bug_report {
      data = {
        description  : $input.description
        contact_email: $email
        page_url     : $input.page_url
        user_agent   : $input.user_agent
        viewport     : $input.viewport
        status       : "new"
      }
    } as $report
  }

  response = {success: true, id: $report.id}
  guid = "PSSiWmN51R1zr3Qg4XXKgNVHlQs"
}