// Wrapper to call payment/release_feud_payout by legacy name
function "10_release_feud_payout" {
  input {
    int feud_id
  }

  stack {
    function.run "payment/release_feud_payout" {
      input = {feud_id: $input.feud_id}
    } as $result
  }

  response = $result
  guid = "9gzMPHTnv-nm02N-u845P-INLBc"
}