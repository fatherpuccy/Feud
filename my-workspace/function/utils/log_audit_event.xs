// Inserts a single audit_log row for a financial state change.
// All inputs are optional except `action` so callers can omit irrelevant fields.
function "utils/log_audit_event" {
  input {
    int user_id?
    text endpoint? filters=trim
    int feud_id?
    int dispute_id?
    text action filters=trim|min:1
    json before_state?
    json after_state?
  }

  stack {
    db.add audit_log {
      data = {
        user_id     : $input.user_id
        endpoint    : $input.endpoint
        feud_id     : $input.feud_id
        dispute_id  : $input.dispute_id
        action      : $input.action
        before_state: $input.before_state
        after_state : $input.after_state
      }
    } as $__
  }

  response = null
  guid = "JsFLEaE9gHtZ6LyP5NWA5ApQKeA"
}