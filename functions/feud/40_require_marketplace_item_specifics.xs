// Ensure required marketplace item specifics are present and non-empty.
function "feud/require_marketplace_item_specifics" {
  input {
    json item_specifics?
  }

  stack {
    var $specifics {
      value = $input.item_specifics|first_notnull:[]
    }

    var $has_category {
      value = false
    }

    var $category_value {
      value = ""
    }

    var $category_allowed {
      value = false
    }

    var $allowed_categories {
      value = [
        "Electronics",
        "Gaming",
        "Fashion & Sneakers",
        "Luxury",
        "Vehicles",
        "Home & Living",
        "Tools",
        "Collectibles"
      ]
    }

    var $has_condition {
      value = false
    }

    var $condition_value {
      value = ""
    }

    var $condition_allowed {
      value = false
    }

    var $allowed_conditions {
      value = ["New", "Like New", "Used"]
    }

    var $has_ships_from_country {
      value = false
    }

    var $ships_from_country_value {
      value = ""
    }

    var $ships_from_country_allowed {
      value = false
    }

    var $allowed_ships_from_countries {
      value = [
        "United States",
        "Ecuador",
        "El Salvador",
        "Panama",
        "Canada",
        "Austria",
        "Belgium",
        "Croatia",
        "Cyprus",
        "Estonia",
        "Finland",
        "France",
        "Germany",
        "Greece",
        "Ireland",
        "Italy",
        "Latvia",
        "Lithuania",
        "Luxembourg",
        "Malta",
        "Netherlands",
        "Portugal",
        "Slovakia",
        "Slovenia",
        "Spain",
        "Andorra",
        "Monaco",
        "San Marino",
        "Vatican City",
        "Montenegro",
        "Kosovo",
        "United Kingdom",
        "Isle of Man",
        "Jersey",
        "Guernsey",
        "Gibraltar",
        "Australia",
        "Kiribati",
        "Nauru",
        "Tuvalu",
        "China",
        "Japan"
      ]
    }

    foreach ($specifics) {
      each as $spec {
        var $label {
          value = ($spec.label|first_notnull:"") + ""
        }

        var $value_text {
          value = (($spec.value|first_notnull:"") + "")|trim
        }

        conditional {
          if ($value_text != "" && (($label|contains:"category") || ($label|contains:"Category"))) {
            var.update $has_category {
              value = true
            }

            var.update $category_value {
              value = $value_text
            }
          }
        }

        conditional {
          if ($value_text != "" && (($label|contains:"condition") || ($label|contains:"Condition"))) {
            var.update $has_condition {
              value = true
            }

            var.update $condition_value {
              value = $value_text
            }
          }
        }

        conditional {
          if ($value_text != "" && (($label|contains:"ship") || ($label|contains:"Ship")) && (($label|contains:"country") || ($label|contains:"Country"))) {
            var.update $has_ships_from_country {
              value = true
            }

            var.update $ships_from_country_value {
              value = $value_text
            }
          }
        }
      }
    }

    foreach ($allowed_ships_from_countries) {
      each as $allowed_country {
        conditional {
          if (($ships_from_country_value|lower|trim) != "" && ($allowed_country|lower|trim) == ($ships_from_country_value|lower|trim)) {
            var.update $ships_from_country_allowed {
              value = true
            }
          }
        }
      }
    }

    foreach ($allowed_categories) {
      each as $allowed_category {
        conditional {
          if (($category_value|lower|trim) != "" && ($allowed_category|lower|trim) == ($category_value|lower|trim)) {
            var.update $category_allowed {
              value = true
            }
          }
        }
      }
    }

    foreach ($allowed_conditions) {
      each as $allowed_condition {
        conditional {
          if (($condition_value|lower|trim) != "" && ($allowed_condition|lower|trim) == ($condition_value|lower|trim)) {
            var.update $condition_allowed {
              value = true
            }
          }
        }
      }
    }

    precondition ($has_category == true) {
      error_type = "inputerror"
      error = "Item specifics must include Category"
    }

    precondition ($category_allowed == true) {
      error_type = "inputerror"
      error = "Category must be selected from the supported category list"
    }

    precondition ($has_ships_from_country == true) {
      error_type = "inputerror"
      error = "Item specifics must include Ships-from country"
    }

    precondition ($ships_from_country_allowed == true) {
      error_type = "inputerror"
      error = "Ships-from country must be selected from the supported country list"
    }

    precondition ($has_condition == true) {
      error_type = "inputerror"
      error = "Item specifics must include Condition"
    }

    precondition ($condition_allowed == true) {
      error_type = "inputerror"
      error = "Condition must be selected from: New, Like New, Used"
    }

    var $response {
      value = {ok: true}
    }
  }

  response = $response
}
