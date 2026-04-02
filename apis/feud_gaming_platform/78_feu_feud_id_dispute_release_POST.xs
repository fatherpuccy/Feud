// Resolve a dispute by releasing payout
query "feu/{feud_id}/dispute/release" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to release
    int feud_id? filters=min:1
  
    // Optional resolution notes
    text resolution_notes? filters=trim
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:dispute_release:" + ($auth.id|to_text)
        max_requests  : 1
        window_seconds: 60
      }
    } as $rl
  
    function.run "feud/resolve_dispute_release" {
      input = {
        feud_id         : $input.feud_id
        resolution_notes: $input.resolution_notes
      }
    } as $result
  }

  response = $result
}