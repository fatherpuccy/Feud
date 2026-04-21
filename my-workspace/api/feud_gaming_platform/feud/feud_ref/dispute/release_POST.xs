// Resolve a dispute by releasing payout
query "feud/{feud_ref}/dispute/release" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to release
    text feud_ref filters=trim|min:1
  
    // Optional resolution notes
    text resolution_notes? filters=trim
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/resolve_dispute_release" {
      input = {
        feud_id         : $feud.id
        resolution_notes: $input.resolution_notes
      }
    } as $result
  }

  response = $result
  guid = "8VpTsDmvonmMYf-nqxx6Y8zLbuY"
}