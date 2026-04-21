// DEPRECATED — Stripe Connect onboarding replaced by Centrobill payout setup (P1/P3).
// Endpoint retained as a stub to avoid route 404 during transition.
query stripe_connect_onboarding verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    text return_url? filters=trim
    text refresh_url? filters=trim
  }

  stack {
    precondition (false) {
      error_type = "inputerror"
      error = "Stripe Connect onboarding has been replaced. Use /seller_payout_setup instead."
    }
  }

  response = {ok: false}
  guid = "0DXLpb_AIzZDmf8gZ_735NPqHkc"
}