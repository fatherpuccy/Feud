// Admin one-off: set boost_type.use_price_cents by (game_id, boost_key).
// prices: [{game_id, boost_key, cents}]. Run with `xano function run`.
// Returns each row it changed, and any pair it couldn't find.
function "balance/set_use_prices" {
  input {
    json prices
  }

  stack {
    var $changed {
      value = []
    }

    var $missing {
      value = []
    }

    foreach ($input.prices) {
      each as $p {
        db.query boost_type {
          where = $db.boost_type.game_id == $p.game_id && $db.boost_type.boost_key == $p.boost_key
          return = {type: "single"}
        } as $row

        conditional {
          if ($row == null) {
            array.push $missing {
              value = $p
            }
          }

          else {
            db.edit boost_type {
              field_name = "id"
              field_value = $row.id
              data = {use_price_cents: $p.cents}
            } as $updated

            array.push $changed {
              value = {
                id             : $updated.id
                game_id        : $updated.game_id
                boost_key      : $updated.boost_key
                enabled        : $updated.enabled
                use_price_cents: $updated.use_price_cents
              }
            }
          }
        }
      }
    }
  }

  response = {changed: $changed, missing: $missing}
  guid = "A46QjmJJO6R9ci1yFvii-nEEKes"
}
