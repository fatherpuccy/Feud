// One-time fix: restore is_free=true for feuds whose entry_fee_amount is 0 or null.
// These were free feuds before the is_free column was accidentally dropped and
// re-added with a default of false, which reset all existing values.
// Paid feuds (entry_fee_amount > 0) already have is_free=false and are untouched.
task restore_free_feud_flag {
  stack {
    // Fetch all feuds that have zero or no entry fee but are incorrectly marked as not-free
    db.query feud {
      where = ($db.feud.entry_fee_amount == 0 || $db.feud.entry_fee_amount == null) && $db.feud.is_free != true
      return = {type: "list"}
    } as $free_feuds

    var $fixed_count {
      value = 0
    }

    foreach ($free_feuds) {
      each as $feud {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {is_free: true}
        }

        var.update $fixed_count {
          value = $fixed_count + 1
        }
      }
    }
  }

  schedule = [{starts_on: 2026-05-18 12:00:00+0000, freq: 525600}]
  tags = ["maintenance", "one-time"]
  guid = "restore_free_feud_flag_2026_05"
}