// DEPRECATED — Stripe Connect status replaced by Centrobill payout status (P3-01).
// Endpoint retained as a stub to avoid route 404 during transition.
query stripe_connect_status verb=GET {
  api_group = "Payment"
  auth = "user"

  input {
  }

  stack {
    precondition (false) {
      error_type = "inputerror"
      error = "Stripe Connect status has been replaced. Use /seller_payout_status instead."
    }
  }

  response = {ok: false}
  guid = "75xW4-8C7MLpNKVMK7WsW6RnIQo"
}