// Resolve a dispute with refunds
query "feu/{feud_id}/dispute/refund" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to refund
    int feud_id? filters=min:1
  
    // Optional resolution notes
    text resolution_notes? filters=trim
  }

  stack {
    function.run "feud/resolve_dispute_refund" {
      input = {
        feud_id         : $input.feud_id
        resolution_notes: $input.resolution_notes
      }
    } as $result
  }

  response = $result
  guid = "G86soAbJcxP_K0Oe0haBKGf-aZc"
}