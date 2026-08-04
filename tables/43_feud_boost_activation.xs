// One row per Boost the player actually spent, created server-side by
// POST /feud/{feud_id}/player/{player_id}/boost/activate.
//
// attempt_id starts null and is bound later, server-side, to the first attempt
// the player submits after activating (see functions/feud/40_boost_bind_activations.xs).
// That binding is what drives the yellow star on the leaderboard, and it is
// derived entirely from server timestamps — the client never asserts that a run
// was boosted, so a player cannot hide the star by withholding a request.
table feud_boost_activation {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }

    int feud_player_id {
      table = "feud_player"
    }

    // Which boost was spent. Matches boost_type.boost_key.
    text boost_key filters=trim|min:1

    // One-time game-start nonce of the run this boost was fired in, when the
    // client supplied one. Diagnostic only — binding does not depend on it.
    text attempt_nonce?

    // Which game the boost was spent in, e.g. "road-hopper"
    text game_slug?

    // Effect window granted by the server (Road Hopper: 5000)
    int duration_ms filters=min:1
    timestamp activated_at?=now
    timestamp expires_at

    // Bound server-side to the run this boost was used in
    int attempt_id? {
      table = "feud_attempt"
    }

    timestamp bound_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "attempt_id", op: "asc"}]}
    {type: "btree", field: [{name: "activated_at", op: "asc"}]}
  ]
  guid = "__roDdJRgXFMbzLLCx0GP2zyOpo"
}
