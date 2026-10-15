// Gross paid boost sales for a feud, in USD cents, across single packs,
// combos and Unlimited Passes. Refunded, pending, failed and expired rows
// are excluded, so a refund lowers the total.
function "feud/boost_sales_cents" {
  input {
    int feud_id
  }

  stack {
    db.query feud_boost_purchase {
      where = $db.feud_boost_purchase.feud_id == $input.feud_id && $db.feud_boost_purchase.status == "paid"
      return = {type: "list"}
    } as $pack_rows
  
    db.query feud_boost_combo_purchase {
      where = $db.feud_boost_combo_purchase.feud_id == $input.feud_id && $db.feud_boost_combo_purchase.status == "paid"
      return = {type: "list"}
    } as $combo_rows
  
    // Passes granted for free by the Feud team (provider "comp") are not sales.
    db.query feud_boost_unlimited_purchase {
      where = $db.feud_boost_unlimited_purchase.feud_id == $input.feud_id && $db.feud_boost_unlimited_purchase.status == "paid" && $db.feud_boost_unlimited_purchase.provider != "comp"
      return = {type: "list"}
    } as $pass_rows
  
    var $boost_rows {
      value = $pack_rows
        |merge:$combo_rows
        |merge:$pass_rows
    }
  
    var $boost_cents {
      value = 0
    }
  
    foreach ($boost_rows) {
      each as $b {
        var $row_currency {
          value = $b.currency|first_notnull:"usd"|to_lower
        }
      
        conditional {
          if ($row_currency == "usd") {
            var.update $boost_cents {
              value = $boost_cents + ($b.total_amount_cents|first_notnull:0)
            }
          }
        }
      }
    }
  }

  response = $boost_cents
  guid = "Y_5VKbnm-0gsneUdDYg5kBOsyno"
}