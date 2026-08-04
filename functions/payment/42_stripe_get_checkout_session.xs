// Read a Checkout Session straight from Stripe over TLS using the secret key.
//
// Everything the platform believes about a payment comes from here, never from
// a request body. A forged webhook can at most name a session id; it cannot
// make Stripe report that session as paid.
function "payment/stripe_get_checkout_session" {
  input {
    text session_id filters=trim|min:1
  }

  stack {
    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }

    api.request {
      url = "https://api.stripe.com/v1/checkout/sessions/" ~ $input.session_id
      method = "GET"
      params = {}
      headers = []
        |push:"Authorization: Bearer " ~ $env.PAYMENT_PROVIDER_API_KEY
        |push:"Accept: application/json"
    } as $stripe_response

    precondition ($stripe_response.response.status >= 200 && $stripe_response.response.status < 300) {
      error_type = "inputerror"
      error = "Stripe session lookup failed"
    }
  }

  response = $stripe_response.response.result
  guid = "vZv8gxk_ge0zZsccsnf9g--M9T0"
}
