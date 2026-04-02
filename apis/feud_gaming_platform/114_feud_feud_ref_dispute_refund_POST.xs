// Resolve a dispute with refunds
query "feud/{feud_ref}/dispute/refund" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to refund
    text feud_ref filters=trim|min:1
  
    // Optional resolution notes
    text resolution_notes? filters=trim
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:dispute_refund:" + ($auth.id|to_text)
        max_requests  : 1
        window_seconds: 60
      }
    } as $rl
  
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/resolve_dispute_refund" {
      input = {
        feud_id         : $feud.id
        resolution_notes: $input.resolution_notes
      }
    } as $result
  }

  response = $result
}