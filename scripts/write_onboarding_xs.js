const fs = require("fs");
const path = require("path");

const content = `// Create or refresh a Stripe Connect onboarding link for the authenticated seller.
query stripe_connect_onboarding verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    text return_url filters=trim|min:1
    text refresh_url filters=trim|min:1
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $user

    precondition ($user != null) {
      error_type = "inputerror"
      error = "User not found."
    }

    var $secret_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }

    precondition ($secret_key != "") {
      error_type = "inputerror"
      error = "Payment provider API key is not configured."
    }

    var $account_id {
      value = ($user.stripe_account_id|first_notnull:"")|trim
    }

    var $account_create {
      value = {response: {status: 0, result: {}}}
    }

    conditional {
      if ($account_id == "") {
        api.request {
          url = "https://api.stripe.com/v1/accounts"
          method = "POST"
          params = {}
            |set:"type":"express"
            |set:"business_type":"individual"
            |set:"email":(($user.email|first_notnull:"")|trim)
            |set:"metadata[user_id]":($user.id|to_text)
            |set:"capabilities[card_payments][requested]":"true"
            |set:"capabilities[transfers][requested]":"true"
            |set:"business_profile[url]":"https://feuds.ca"
            |set:"business_profile[mcc]":"7999"
            |set:"business_profile[product_description]":"Online competitive gaming and shopping platform"
          headers = []
            |push:"Authorization: Bearer " ~ $secret_key
            |push:"Content-Type: application/x-www-form-urlencoded"
        } as $account_create

        conditional {
          if ($account_create.response.status >= 400) {
            throw {
              name = "PaymentProviderError"
              value = (($account_create.response.result.error.message|first_notnull:"")|to_text)|first_notempty:"Stripe account creation failed."
            }
          }
        }

        precondition (($account_create.response.result.id|first_notnull:"") != "") {
          error_type = "inputerror"
          error = "Stripe did not return an account ID."
        }

        var.update $account_id {
          value = (($account_create.response.result.id|first_notnull:"")|to_text)|trim
        }
      }
    }

    var $account_link {
      value = {response: {status: 0, result: {}}}
    }

    api.request {
      url = "https://api.stripe.com/v1/account_links"
      method = "POST"
      params = {}
        |set:"account":$account_id
        |set:"refresh_url":$input.refresh_url
        |set:"return_url":$input.return_url
        |set:"type":"account_onboarding"
      headers = []
        |push:"Authorization: Bearer " ~ $secret_key
        |push:"Content-Type: application/x-www-form-urlencoded"
    } as $account_link

    conditional {
      if ($account_link.response.status >= 400) {
        throw {
          name = "PaymentProviderError"
          value = (($account_link.response.result.error.message|first_notnull:"")|to_text)|first_notempty:"Stripe onboarding link creation failed."
        }
      }
    }

    var $onboarding_url {
      value = (($account_link.response.result.url|first_notnull:"")|to_text)|trim
    }

    precondition ($onboarding_url != "") {
      error_type = "inputerror"
      error = "Stripe did not return an onboarding URL. Please try again."
    }

    var $account_status {
      value = {response: {status: 0, result: {}}}
    }

    api.request {
      url = "https://api.stripe.com/v1/accounts/" ~ $account_id
      method = "GET"
      headers = []
        |push:"Authorization: Bearer " ~ $secret_key
    } as $account_status

    conditional {
      if ($account_status.response.status >= 400) {
        throw {
          name = "PaymentProviderError"
          value = (($account_status.response.result.error.message|first_notnull:"")|to_text)|first_notempty:"Stripe account lookup failed."
        }
      }
    }

    var $charges_enabled {
      value = $account_status.response.result.charges_enabled == true
    }

    var $payouts_enabled {
      value = $account_status.response.result.payouts_enabled == true
    }

    var $details_submitted {
      value = $account_status.response.result.details_submitted == true
    }

    var $resolved_status {
      value = ($charges_enabled && $payouts_enabled && $details_submitted) ? "ready" : "pending"
    }

    conditional {
      if ($resolved_status == "ready") {
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {
            stripe_account_id              : $account_id
            provider_consumer_id           : $account_id
            provider_payout_destination_id : $account_id
            provider_payout_method         : "payment_account_id"
            provider_payout_status         : "ready"
            provider_payout_ready_at       : "now"
            provider_last_error            : ""
          }
        }
      }

      else {
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {
            stripe_account_id              : $account_id
            provider_consumer_id           : $account_id
            provider_payout_destination_id : $account_id
            provider_payout_method         : "payment_account_id"
            provider_payout_status         : "pending"
            provider_payout_ready_at       : null
            provider_last_error            : ""
          }
        }
      }
    }
  }

  response = {
    url                           : $onboarding_url
    account_id                    : $account_id
    charges_enabled               : $charges_enabled
    payouts_enabled               : $payouts_enabled
    details_submitted             : $details_submitted
    provider_payout_status        : $resolved_status
    provider_consumer_id          : $account_id
    provider_payout_destination_id: $account_id
  }
  guid = "0DXLpb_AIzZDmf8gZ_735NPqHkc"
}
`;

const dest = path.join(__dirname, "..", "my-workspace", "api", "payment", "stripe_connect_onboarding_POST.xs");
fs.writeFileSync(dest, content, "utf8");
console.log("Written:", dest);
console.log("Lines:", content.split("\n").length);
