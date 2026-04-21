// DISABLED — Dispute refund-all is not a valid resolution flow.
// The only dispute resolution is platform-retain (release_to_platform).
query "admin/disputes/{dispute_id}/refund_players" verb=POST {
  api_group = "admin_dispute"
  auth = "feud_admin"

  input {
    int dispute_id filters=min:1
    text resolution_notes? filters=trim
  }

  stack {
    precondition (false) {
      error_type = "inputerror"
      error = "Dispute refund-all is not available. Use platform-retain resolution instead."
    }
  }

  response = {ok: false}
  tags = ["admin", "disputes"]
  guid = "PNgYt6vGEbjWeeQTOQTa3xDx29Q"
}