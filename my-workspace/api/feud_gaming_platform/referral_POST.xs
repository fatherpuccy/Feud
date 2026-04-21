// Add referral record (public — called from unauthenticated player registration flow)
query referral verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = "referral"
    }
  }

  stack {
    // Validate that the referenced feud exists and is active before inserting
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null && $feud.status == "active") {
      error_type = "inputerror"
      error = "Invalid or inactive feud."
    }
  
    db.add referral {
      data = {created_at: "now"}
    } as $referral
  }

  response = $referral
  guid = "qzGtMsk7Nr58aMpEAuNFgf12oTE"
}