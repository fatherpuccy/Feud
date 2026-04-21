// DEPRECATED — Stripe webhook replaced by Centrobill IPN (90_centrobill_ipn_POST.xs, P4-02).
// Endpoint retained as a stub to avoid route 404 during transition.
query stripe_webhook verb=POST {
  api_group = "Payment"

  input {
  }

  stack {
    precondition (false) {
      error_type = "inputerror"
      error = "Stripe webhook has been replaced by Centrobill IPN. This endpoint is no longer active."
    }
  }

  response = {ok: false}
  tags = ["payment"]
  guid = "F39XAgGORkm6zqE2xzFoRxnkx-k"
}