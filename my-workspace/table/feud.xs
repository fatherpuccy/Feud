table feud {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int user_id {
      table = "user"
    }
  
    text title filters=trim
    text description filters=trim
  
    // Make slug non-empty so it can safely be indexed as unique
    text slug filters=trim|min:1
  
    // Item specifics captured at listing time (label/value pairs).
    json item_specifics?
  
    // What the prize includes, one entry per item (a prize is often a bundle):
    // ["iPhone 17", "MacBook Air", ...]. Required by the create form and
    // listed on the public feud page. Written via feud/clean_prize_includes.
    json prize_includes?
  
    // What each winning place gets, 1st first: [["iPhone 17", "Case"],
    // ["AirPods"], ...], one "Includes" list per place up to winners_count.
    // prize_includes mirrors the 1st-place list. Null on feuds created before
    // 2026-11-05, which show prize_includes for every winner.
    // Written via feud/clean_prize_includes_by_place.
    json prize_includes_by_place?

    // Countries the feud is open to, as ISO 3166 alpha-2 codes (["QA", "AE"]).
    // Visitors elsewhere don't see it listed and can't open or join it. Null
    // or [] means open everywhere. Written via feud/clean_allowed_countries;
    // the visitor's country comes from geo/viewer_country.
    json allowed_countries?

    attachment[]? item_media?
    int game_id {
      table = "game_library"
    }
  
    timestamp start_time
    timestamp end_time
    decimal platform_fee_percent?=10 filters=min:0
    int players_count? filters=min:0
    enum status {
      values = ["active", "completed", "cancelled"]
    }
  
    // Moderation fields
    enum moderation_status?=pending_review {
      values = ["pending_review", "approved", "removed"]
    }
  
    timestamp reviewed_at?
    int reviewed_by_admin_id? {
      table = "feud_admin"
    }
  
    timestamp removed_at?
    text removal_reason? filters=trim
  
    // Winning player
    int winner_feud_player_id? {
      table = "feud_player"
    }
  
    int winner_time_ms?
    decimal entry_fee_amount? filters=min:0
    text entry_fee_currency?=usd filters=trim
    decimal revenue_amount? filters=min:0
    text revenue_currency? filters=trim
  
    // Scheduled deletion timestamp (30 days after closure)
    timestamp delete_at?
  
    // Total number of public FeudPublic page views (impressions)
    int impressions_count? filters=min:0
  
    // Whether this feud requires no payment (players can join and attempt for free)
    bool is_free?
  
    // Whether this feud is hidden from the Marketplace (accessible via direct link only)
    bool is_private?
  
    // How many top players the host awards when the feud ends
    int winners_count?=1 filters=min:1|max:10
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "slug", op: "asc"}]}
    {type: "btree", field: [{name: "user_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree", field: [{name: "start_time", op: "asc"}]}
    {type: "btree", field: [{name: "end_time", op: "asc"}]}
    {type: "btree", field: [{name: "delete_at", op: "asc"}]}
  ]

  guid = "IRSfBWnp2Y422gpUMCXFsjLpsgE"
}