// Weekly (Mondays 14:00 UTC): pay every host and referrer their available
// boost earnings, then send what's left of Feud's available balance to
// Feud's bank, keeping back whatever is still owed to hosts.
// Requires Feud's own Stripe payouts to be set to manual.
// Does nothing until PAYOUT_PROVIDER_API_KEY is set.
task "payout/weekly_transfers" {
  stack {
    function.run "payout/run_weekly_transfers" as $summary
  }

  schedule = [{starts_on: 2026-10-05 14:00:00+0000, freq: 604800}]
  tags = ["payout", "boost"]
  guid = "FRQa7pTvk7wGB5ocTqsWw1HVIgo"
}