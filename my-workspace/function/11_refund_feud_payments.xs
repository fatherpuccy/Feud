// Wrapper to call payment/refund_feud_payments by legacy name
function "11_refund_feud_payments" {
  input {
    int feud_id
  }

  stack {
    function.run "payment/refund_feud_payments" {
      input = {feud_id: $input.feud_id}
    } as $result
  }

  response = $result
  guid = "btWarL7A-Rn8Pjj_9iFH7xnwMKc"
}