//  Hourly: turn newly paid boost sales into earnings, handle refunds, and
//  release earnings from the 7-day hold.
// 
//  Only purchases whose Checkout Session matches the payout key's mode are
//  touched: a sandbox key (sk_test_) only sees cs_test_ sessions and the live
//  key only sees cs_live_ ones, so testing never mixes with real money.
//  Does nothing until PAYOUT_PROVIDER_API_KEY is set.
task "payout/record_earnings" {
  stack {
    function.run "payout/run_record_earnings" as $summary
  }

  schedule = [{starts_on: 2026-09-29 00:05:00+0000, freq: 3600}]
  tags = ["payout", "boost"]
  guid = "CiBpPeCF65xn82dzIjyySPmL6SY"
}