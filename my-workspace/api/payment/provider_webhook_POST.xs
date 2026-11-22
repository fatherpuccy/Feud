// Handles Stripe webhook events for feud payments and referral attempts.
query provider_webhook verb=POST {
  api_group = "Payment"

  input {
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    // Extract Stripe event fields from the webhook payload
    var $event_id {
      value = ($raw_input.id|first_notnull:"")|to_text|trim
    }
  
    var $event_type {
      value = ($raw_input.type|first_notnull:"")|to_text|trim
    }
  
    precondition ($event_id != "" && $event_type != "") {
      error_type = "inputerror"
      error = "Invalid webhook payload"
    }
  
    // Verify the event is real by retrieving it from Stripe API.
    // This is the officially supported alternative to HMAC signature verification.
    var $secret_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($secret_key != "") {
      error_type = "inputerror"
      error = "Payment provider not configured"
    }
  
    // Extract connected account ID (present on Stripe Connect webhook events)
    var $connected_account_id {
      value = ($raw_input.account|first_notnull:"")|to_text|trim
    }
  
    // Build verification headers — Connect events must be scoped to the connected account
    var $verify_headers {
      value = []
        |push:"Authorization: Bearer " ~ $secret_key
    }
  
    conditional {
      if ($connected_account_id != "") {
        var.update $verify_headers {
          value = $verify_headers
            |push:"Stripe-Account: " ~ $connected_account_id
        }
      }
    }
  
    var $verify_response {
      value = {}
    }
  
    api.request {
      url = "https://api.stripe.com/v1/events/" ~ $event_id
      method = "GET"
      headers = $verify_headers
    } as $verify_response
  
    precondition ($verify_response.response.status == 200) {
      error_type = "unauthorized"
      error = "Webhook verification failed — event not found in Stripe"
    }
  
    // Use the verified event data (from Stripe API, not raw webhook body)
    var $verified_event {
      value = $verify_response.response.result
    }
  
    var $event_data_wrapper {
      value = $verified_event.data
    }
  
    var $event_object {
      value = $event_data_wrapper.object
    }
  
    precondition ($event_object != null) {
      error_type = "inputerror"
      error = "Missing event data object"
    }
  
    // ===== BOOST BALANCE TOP-UPS =====
    // Handled first, and every top-up event returns here: the legacy
    // paid-entry branches below would otherwise treat a top-up as an entry
    // fee (create a feud_payment, grant an attempt). A settle failure is left
    // to throw so Stripe retries the event. See docs/boost_balance_spec.md.
    var $topup_session_id {
      value = ""
    }

    conditional {
      if ($event_type == "checkout.session.completed" || $event_type == "checkout.session.expired") {
        var $topup_session_raw {
          value = $event_object.id ?? ""
        }

        var.update $topup_session_id {
          value = $topup_session_raw|to_text|trim
        }
      }
    }

    conditional {
      if ($topup_session_id != "") {
        db.query boost_balance_topup {
          where = $db.boost_balance_topup.provider_session_id == $topup_session_id
          return = {type: "single"}
        } as $webhook_topup

        conditional {
          if ($webhook_topup != null) {
            conditional {
              if ($event_type == "checkout.session.completed") {
                function.run "balance/settle_topup" {
                  input = {session_id: $topup_session_id}
                } as $_topup_settled
              }

              elseif ($webhook_topup.status == "pending") {
                db.edit boost_balance_topup {
                  field_name = "id"
                  field_value = $webhook_topup.id
                  data = {status: "expired"}
                } as $_topup_expired
              }
            }

            return {
              value = {status: "ok", boost_topup: true}
            }
          }
        }
      }
    }

    conditional {
      if (($event_type == "charge.refunded" || $event_type == "charge.dispute.created" || $event_type == "charge.dispute.closed") && $connected_account_id == "") {
        var $topup_intent_raw {
          value = $event_object.payment_intent ?? ""
        }

        var $topup_intent_id {
          value = $topup_intent_raw|to_text|trim
        }

        var $topup_charge_id {
          value = ""
        }

        var $topup_dispute_status {
          value = ""
        }

        var $topup_amount_refunded {
          value = 0
        }

        conditional {
          if ($event_type == "charge.refunded") {
            var $topup_charge_raw {
              value = $event_object.id ?? ""
            }

            var.update $topup_charge_id {
              value = $topup_charge_raw|to_text|trim
            }

            var $topup_refunded_raw {
              value = $event_object.amount_refunded ?? 0
            }

            var.update $topup_amount_refunded {
              value = $topup_refunded_raw|to_int
            }
          }

          else {
            var $topup_dispute_charge_raw {
              value = $event_object.charge ?? ""
            }

            var.update $topup_charge_id {
              value = $topup_dispute_charge_raw|to_text|trim
            }

            var $topup_dispute_status_raw {
              value = $event_object.status ?? ""
            }

            var.update $topup_dispute_status {
              value = $topup_dispute_status_raw|to_text|trim
            }
          }
        }

        function.run "balance/topup_payment_event" {
          input = {
            event_type       : $event_type
            charge_id        : $topup_charge_id
            payment_intent_id: $topup_intent_id
            dispute_status   : $topup_dispute_status
            amount_refunded  : $topup_amount_refunded
            event_id         : $event_id
          }
        } as $topup_event

        conditional {
          if ($topup_event.handled == true) {
            return {
              value = {status: "ok", boost_topup: true}
            }
          }
        }
      }
    }

    // ===== CHECKOUT.SESSION.COMPLETED =====
    conditional {
      if ($event_type == "checkout.session.completed") {
        var $cs_payment_status {
          value = ($event_object.payment_status|first_notnull:"")|to_text|trim
        }
      
        // Only process if payment is actually collected
        conditional {
          if ($cs_payment_status == "paid") {
            var $session_id {
              value = ($event_object.id|first_notnull:"")|to_text|trim
            }
          
            var $cs_payment_intent_id {
              value = ($event_object.payment_intent|first_notnull:"")|to_text|trim
            }
          
            var $cs_metadata {
              value = $event_object.metadata
            }
          
            var $meta_feud_id {
              value = ($cs_metadata.feud_id|first_notnull:"")|to_text|trim
            }
          
            var $meta_feud_player_id {
              value = ($cs_metadata.feud_player_id|first_notnull:"")|to_text|trim
            }
          
            var $meta_entry_id {
              value = ($cs_metadata.entry_id|first_notnull:"")|to_text|trim
            }
          
            var $meta_username {
              value = ($cs_metadata.username|first_notnull:"")|to_text|trim
            }
          
            var $meta_referrer_code_used {
              value = ($cs_metadata.referrer_code_used|first_notnull:"")|to_text|trim
            }
          
            var $feud_id {
              value = $meta_feud_id|to_int
            }
          
            var $feud_player_id {
              value = $meta_feud_player_id|to_int
            }
          
            var $entry_id {
              value = null
            }
          
            conditional {
              if ($meta_entry_id != "" && $meta_entry_id != "null") {
                var.update $entry_id {
                  value = $meta_entry_id|to_int
                }
              }
            }
          
            // Convert amount from smallest units (cents) to major units (dollars)
            var $stripe_amount_total {
              value = $event_object.amount_total|first_notnull:0
            }
          
            var $stripe_currency {
              value = ($event_object.currency|first_notnull:"usd")|to_text|trim
            }
          
            function.run "payment/normalize_currency" {
              input = {currency: $stripe_currency}
            } as $currency_info
          
            var $payment_amount {
              value = $stripe_amount_total
            }
          
            conditional {
              if ($currency_info.exponent == 2) {
                var.update $payment_amount {
                  value = ($stripe_amount_total / 100)|round:2
                }
              }
            }
          
            // Idempotency: check if this session was already processed
            var $already_processed {
              value = false
            }
          
            conditional {
              if ($session_id != "") {
                db.query feud_payment {
                  where = $db.feud_payment.provider_ref == $session_id && $db.feud_payment.provider == "stripe"
                  return = {type: "list"}
                } as $session_matches
              
                var $existing_pay {
                  value = $session_matches|first
                }
              
                conditional {
                  if ($existing_pay != null && ($existing_pay.status == "held" || $existing_pay.status == "released")) {
                    var.update $already_processed {
                      value = true
                    }
                  }
                }
              }
            }
          
            conditional {
              if ($already_processed != true) {
                db.transaction {
                  stack {
                    // Find the pending payment record created at checkout time
                    var $payment_record {
                      value = null
                    }
                  
                    // Match by session ID (provider_ref)
                    conditional {
                      if ($session_id != "") {
                        db.query feud_payment {
                          where = $db.feud_payment.provider_ref == $session_id && $db.feud_payment.provider == "stripe" && $db.feud_payment.status == "authorized"
                          return = {type: "list"}
                        } as $ref_matches
                      
                        var.update $payment_record {
                          value = $ref_matches|first
                        }
                      }
                    }
                  
                    // Fallback: match by payment intent ID
                    conditional {
                      if ($payment_record == null && $cs_payment_intent_id != "") {
                        db.query feud_payment {
                          where = $db.feud_payment.provider_order_id == $cs_payment_intent_id && $db.feud_payment.provider == "stripe" && $db.feud_payment.status == "authorized"
                          return = {type: "list"}
                        } as $pi_matches
                      
                        var.update $payment_record {
                          value = $pi_matches|first
                        }
                      }
                    }
                  
                    // Fallback: match by feud + player + authorized status
                    conditional {
                      if ($payment_record == null && $feud_id != null && $feud_player_id != null) {
                        db.query feud_payment {
                          where = $db.feud_payment.feud_id == $feud_id && $db.feud_payment.feud_player_id == $feud_player_id && $db.feud_payment.status == "authorized" && $db.feud_payment.provider == "stripe"
                          return = {type: "list"}
                        } as $pending_matches
                      
                        var.update $payment_record {
                          value = $pending_matches|first
                        }
                      }
                    }
                  
                    conditional {
                      if ($payment_record != null) {
                        db.edit feud_payment {
                          field_name = "id"
                          field_value = $payment_record.id
                          data = {
                            status                 : "held"
                            amount                 : $payment_amount
                            currency               : $currency_info.currency
                            provider_order_id      : $cs_payment_intent_id
                            provider_transaction_id: $event_id
                            provider_status_code   : "paid"
                            provider_status_text   : "checkout.session.completed"
                            provider_payload_raw   : $raw_input
                          }
                        } as $payment_record
                      }
                    
                      else {
                        // No pending record found — create one (edge case)
                        db.add feud_payment {
                          data = {
                            feud_id                : $feud_id
                            entry_id               : $entry_id
                            feud_player_id         : $feud_player_id
                            amount                 : $payment_amount
                            currency               : $currency_info.currency
                            status                 : "held"
                            provider               : "stripe"
                            provider_ref           : $session_id
                            provider_order_id      : $cs_payment_intent_id
                            provider_transaction_id: $event_id
                            provider_status_code   : "paid"
                            provider_status_text   : "checkout.session.completed"
                            provider_payload_raw   : $raw_input
                            username               : $meta_username
                            referral_code          : $meta_username
                            referrer_code_used     : $meta_referrer_code_used
                          }
                        } as $payment_record
                      }
                    }
                  
                    // --- Grant attempt to paying player ---
                    db.query feud_player {
                      where = $db.feud_player.feud_id == $feud_id && $db.feud_player.id == $feud_player_id
                      return = {type: "list"}
                    } as $players
                  
                    var $player {
                      value = $players|first
                    }
                  
                    conditional {
                      if ($player != null) {
                        // Re-read player inside transaction to get latest committed attempts_available
                        db.get feud_player {
                          field_name = "id"
                          field_value = $player.id
                        } as $player_fresh
                      
                        db.edit feud_player {
                          field_name = "id"
                          field_value = $player_fresh.id
                          data = {
                            attempts_available: ($player_fresh.attempts_available|first_notnull:0) + 1
                          }
                        } as $player
                      
                        // --- Check if this is the buyer's first successful payment ---
                        db.query feud_payment {
                          where = $db.feud_payment.feud_player_id == $feud_player_id && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
                          return = {type: "list"}
                        } as $paid_history
                      
                        var $paid_count {
                          value = $paid_history|count
                        }
                      
                        // --- Referral bonus: grant attempt to the referrer ONLY on first purchase ---
                        var $referrer_code_used {
                          value = ($meta_referrer_code_used|first_notnull:"")|trim
                        }
                      
                        conditional {
                          if ($referrer_code_used != "" && $paid_count == 1) {
                            db.query feud_player {
                              where = $db.feud_player.feud_id == $feud_id && ($db.feud_player.referral_code == $referrer_code_used || $db.feud_player.username == $referrer_code_used) && $db.feud_player.id != $player.id
                              return = {type: "list"}
                            } as $referrer_players
                          
                            var $referrer_player {
                              value = $referrer_players|first
                            }
                          
                            conditional {
                              if ($referrer_player != null) {
                                // Re-read referrer inside transaction for latest committed value
                                db.get feud_player {
                                  field_name = "id"
                                  field_value = $referrer_player.id
                                } as $referrer_player_fresh
                              
                                db.edit feud_player {
                                  field_name = "id"
                                  field_value = $referrer_player_fresh.id
                                  data = {
                                    attempts_available: ($referrer_player_fresh.attempts_available|first_notnull:0) + 1
                                  }
                                } as $referrer_player
                              }
                            }
                          }
                        }
                      }
                    }
                  
                    // --- Ensure feud_entry exists and is marked paid on first successful payment ---
                    var $entry_to_update {
                      value = null
                    }
                  
                    conditional {
                      if ($entry_id != null) {
                        db.get feud_entry {
                          field_name = "id"
                          field_value = $entry_id
                        } as $entry_lookup
                      
                        var.update $entry_to_update {
                          value = $entry_lookup
                        }
                      }
                    }
                  
                    conditional {
                      if ($entry_to_update == null && $feud_id != null && $feud_player_id != null) {
                        db.query feud_entry {
                          where = $db.feud_entry.feud_id == $feud_id && $db.feud_entry.feud_player_id == $feud_player_id
                          return = {type: "list"}
                        } as $entries_for_player
                      
                        var.update $entry_to_update {
                          value = $entries_for_player|first
                        }
                      }
                    }
                  
                    // Create feud_entry if none exists (first purchase for this player)
                    conditional {
                      if ($entry_to_update == null && $feud_id != null && $feud_player_id != null) {
                        db.add feud_entry {
                          data = {
                            feud_id       : $feud_id
                            feud_player_id: $feud_player_id
                            status        : "paid"
                          }
                        } as $entry_to_update
                      
                        // Link the new entry to the payment record
                        conditional {
                          if ($payment_record != null) {
                            db.edit feud_payment {
                              field_name = "id"
                              field_value = $payment_record.id
                              data = {entry_id: $entry_to_update.id}
                            } as $payment_record
                          }
                        }
                      }
                    }
                  
                    // Mark existing entry as paid if not already
                    conditional {
                      if ($entry_to_update != null && $entry_to_update.status != "paid") {
                        db.edit feud_entry {
                          field_name = "id"
                          field_value = $entry_to_update.id
                          data = {status: "paid"}
                        } as $entry_to_update
                      }
                    }
                  
                    // --- Update feud revenue and player counts ---
                    db.get feud {
                      field_name = "id"
                      field_value = $feud_id
                    } as $feud_record
                  
                    db.query feud_player {
                      where = $db.feud_player.feud_id == $feud_id
                      return = {type: "count"}
                    } as $registered_player_count
                  
                    var $total_feud_revenue {
                      value = ($feud_record.revenue_amount|first_notnull:0) + $payment_amount
                    }
                  
                    db.edit feud {
                      field_name = "id"
                      field_value = $feud_id
                      data = {
                        players_count   : $registered_player_count
                        revenue_amount  : $total_feud_revenue
                        revenue_currency: $feud_record.entry_fee_currency|first_notnull:$currency_info.currency
                      }
                    } as $updated_feud
                  }
                }
              }
            }
          }
        }
      }
    }
  
    // ===== CHECKOUT.SESSION.EXPIRED =====
    conditional {
      if ($event_type == "checkout.session.expired") {
        var $expired_session_id {
          value = ($event_object.id|first_notnull:"")|to_text|trim
        }
      
        var $expired_metadata {
          value = $event_object.metadata
        }
      
        var $expired_entry_id_raw {
          value = ($expired_metadata.entry_id|first_notnull:"")|to_text|trim
        }
      
        // Mark the authorized payment as failed
        conditional {
          if ($expired_session_id != "") {
            db.query feud_payment {
              where = $db.feud_payment.provider_ref == $expired_session_id && $db.feud_payment.provider == "stripe" && $db.feud_payment.status == "authorized"
              return = {type: "list"}
            } as $expired_matches
          
            var $expired_payment {
              value = $expired_matches|first
            }
          
            conditional {
              if ($expired_payment != null) {
                db.edit feud_payment {
                  field_name = "id"
                  field_value = $expired_payment.id
                  data = {
                    status              : "failed"
                    provider_status_code: "expired"
                    provider_status_text: "checkout.session.expired"
                    provider_payload_raw: $raw_input
                  }
                } as $expired_payment
              }
            }
          }
        }
      
        // Mark entry as cancelled if not already paid
        conditional {
          if ($expired_entry_id_raw != "" && $expired_entry_id_raw != "null") {
            var $expired_entry_id_int {
              value = $expired_entry_id_raw|to_int
            }
          
            db.get feud_entry {
              field_name = "id"
              field_value = $expired_entry_id_int
            } as $expired_entry
          
            conditional {
              if ($expired_entry != null && $expired_entry.status != "paid") {
                db.edit feud_entry {
                  field_name = "id"
                  field_value = $expired_entry_id_int
                  data = {status: "cancelled"}
                } as $expired_entry
              }
            }
          }
        }
      }
    }
  
    // ===== PAYMENT_INTENT.PAYMENT_FAILED =====
    // A failed attempt does NOT mean the checkout is dead — the customer can retry
    // on the Stripe hosted page. Only checkout.session.expired is terminal.
    // We log the error but keep the payment status as "authorized".
    conditional {
      if ($event_type == "payment_intent.payment_failed") {
        var $failed_pi_id {
          value = ($event_object.id|first_notnull:"")|to_text|trim
        }
      
        var $failed_error_msg {
          value = ($event_object.last_payment_error.message|first_notnull:"Payment attempt failed")|to_text
        }
      
        conditional {
          if ($failed_pi_id != "") {
            db.query feud_payment {
              where = $db.feud_payment.provider_order_id == $failed_pi_id && $db.feud_payment.provider == "stripe" && $db.feud_payment.status == "authorized"
              return = {type: "list"}
            } as $failed_pi_matches
          
            var $failed_payment {
              value = $failed_pi_matches|first
            }
          
            conditional {
              if ($failed_payment != null) {
                db.edit feud_payment {
                  field_name = "id"
                  field_value = $failed_payment.id
                  data = {
                    provider_status_code: "payment_failed"
                    provider_status_text: $failed_error_msg
                    provider_payload_raw: $raw_input
                  }
                } as $failed_payment
              }
            }
          }
        }
      }
    }
  
    // ===== PAYMENT_INTENT.SUCCEEDED =====
    // Acknowledged — primary success logic handled by checkout.session.completed
  
    // ===== CHARGE.REFUNDED =====
    conditional {
      if ($event_type == "charge.refunded") {
        var $refund_pi_id {
          value = ($event_object.payment_intent|first_notnull:"")|to_text|trim
        }
      
        conditional {
          if ($refund_pi_id != "") {
            db.query feud_payment {
              where = $db.feud_payment.provider_order_id == $refund_pi_id && $db.feud_payment.provider == "stripe" && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
              return = {type: "list"}
            } as $refund_matches
          
            var $refund_payment {
              value = $refund_matches|first
            }
          
            conditional {
              if ($refund_payment != null) {
                db.edit feud_payment {
                  field_name = "id"
                  field_value = $refund_payment.id
                  data = {
                    status              : "refunded"
                    provider_status_code: "refunded"
                    provider_status_text: "charge.refunded"
                    provider_payload_raw: $raw_input
                  }
                } as $refund_payment
              }
            }
          }
        }
      
        // Boost purchases: a full refund marks the purchase refunded, and the
        // payout job then cancels the host's and referrer's earnings or claws
        // them back from the next payout. Only charges on Feud's own account;
        // wrapped so a lookup failure never fails the webhook.
        conditional {
          if ($connected_account_id == "") {
            var $refund_charge_id {
              value = ($event_object.id|first_notnull:"")|to_text|trim
            }
          
            conditional {
              if ($refund_charge_id|starts_with:"ch_") {
                try_catch {
                  try {
                    function.run "payment/boost_mark_refunded" {
                      input = {charge_id: $refund_charge_id}
                    } as $boost_refund
                  }
                
                  catch {
                    var $boost_refund_error {
                      value = $error.message
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    // ===== CHARGE.DISPUTE.CREATED =====
    // Acknowledged — dispute handling to be extended in future phases
  
    // ===== CHARGE.DISPUTE.CLOSED =====
    // Acknowledged — dispute resolution to be extended in future phases
  
    // ===== ACCOUNT.UPDATED (Connect) =====
    // Fires when a seller's Stripe Connect account fields change.
    // Syncs charges_enabled / payouts_enabled / details_submitted → provider_payout_status.
    conditional {
      if ($event_type == "account.updated") {
        var $acct_id {
          value = ($event_object.id|first_notnull:"")|to_text|trim
        }
      
        conditional {
          if ($acct_id != "") {
            db.query user {
              where = $db.user.provider_consumer_id == $acct_id
              return = {type: "list"}
            } as $acct_user_matches
          
            var $acct_user {
              value = $acct_user_matches|first
            }
          
            conditional {
              if ($acct_user != null) {
                var $acct_charges {
                  value = $event_object.charges_enabled == true
                }
              
                var $acct_payouts {
                  value = $event_object.payouts_enabled == true
                }
              
                var $acct_submitted {
                  value = $event_object.details_submitted == true
                }
              
                var $acct_resolved_status {
                  value = ($acct_charges && $acct_payouts && $acct_submitted) ? "ready" : "pending"
                }
              
                conditional {
                  if ($acct_resolved_status == "ready") {
                    db.edit user {
                      field_name = "id"
                      field_value = $acct_user.id
                      data = {
                        provider_payout_status  : "ready"
                        provider_payout_ready_at: "now"
                        provider_last_error     : ""
                      }
                    }
                  }
                
                  else {
                    db.edit user {
                      field_name = "id"
                      field_value = $acct_user.id
                      data = {
                        provider_payout_status  : "pending"
                        provider_payout_ready_at: null
                        provider_last_error     : ""
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    // ===== ACCOUNT.APPLICATION.DEAUTHORIZED (Connect) =====
    // Fires when a seller revokes platform access to their Stripe Connect account.
    // Clears all payout provider fields so the seller must reconnect.
    conditional {
      if ($event_type == "account.application.deauthorized") {
        conditional {
          if ($connected_account_id != "") {
            db.query user {
              where = $db.user.provider_consumer_id == $connected_account_id
              return = {type: "list"}
            } as $deauth_user_matches
          
            var $deauth_user {
              value = $deauth_user_matches|first
            }
          
            conditional {
              if ($deauth_user != null) {
                db.edit user {
                  field_name = "id"
                  field_value = $deauth_user.id
                  data = {
                    provider_consumer_id          : ""
                    provider_payout_destination_id: ""
                    provider_payout_status        : "not_set"
                    provider_payout_ready_at      : null
                    provider_last_error           : "Seller disconnected their Stripe account."
                  }
                }
              }
            }
          }
        }
      }
    }
  
    // ===== TRANSFER.UPDATED =====
    // Fires when a Stripe Transfer to a connected account changes state.
    // Maps Stripe states → feud_payout status: paid → released, failed/canceled → failed.
    conditional {
      if ($event_type == "transfer.updated") {
        var $transfer_id {
          value = ($event_object.id|first_notnull:"")|to_text|trim
        }
      
        var $transfer_state {
          value = ($event_object.status|first_notnull:"")|to_text|trim
        }
      
        conditional {
          if ($transfer_id != "" && ($transfer_state == "paid" || $transfer_state == "failed" || $transfer_state == "canceled")) {
            db.query feud_payout {
              where = ($db.feud_payout.provider_transaction_id == $transfer_id || $db.feud_payout.provider_ref == $transfer_id) && $db.feud_payout.status == "pending"
              return = {type: "list"}
            } as $transfer_payout_matches
          
            var $transfer_payout {
              value = $transfer_payout_matches|first
            }
          
            conditional {
              if ($transfer_payout != null) {
                var $transfer_final_status {
                  value = $transfer_state == "paid" ? "released" : "failed"
                }
              
                db.edit feud_payout {
                  field_name = "id"
                  field_value = $transfer_payout.id
                  data = {
                    status              : $transfer_final_status
                    provider_status_code: $transfer_state
                    provider_status_text: "transfer.updated"
                    provider_payload_raw: $raw_input
                  }
                }
              }
            }
          }
        }
      }
    }
  
    // ===== PAYOUT.FAILED (Connect) =====
    // Fires when Stripe fails to disburse funds from the seller's Connect balance to their bank.
    // Marks the seller's payout status as "error" so they are prompted to fix their bank details.
    conditional {
      if ($event_type == "payout.failed") {
        var $payout_fail_reason {
          value = ($event_object.failure_message|first_notnull:"Bank payout failed.")|to_text|trim
        }
      
        conditional {
          if ($connected_account_id != "") {
            db.query user {
              where = $db.user.provider_consumer_id == $connected_account_id
              return = {type: "list"}
            } as $payout_fail_user_matches
          
            var $payout_fail_user {
              value = $payout_fail_user_matches|first
            }
          
            conditional {
              if ($payout_fail_user != null) {
                db.edit user {
                  field_name = "id"
                  field_value = $payout_fail_user.id
                  data = {
                    provider_payout_status: "error"
                    provider_last_error   : $payout_fail_reason
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  response = {status: "ok"}
  tags = ["payment"]
  guid = "sBEtq6hoq7jCHvnWrvQHYBFLy0Y"
}