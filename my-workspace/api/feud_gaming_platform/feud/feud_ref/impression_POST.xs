// Record a public FeudPublic page view (impression) and return the new total
query "feud/{feud_ref}/impression" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    // Feud slug or id whose impression is being recorded
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud

    // Only count impressions while the feud is still active
    var $next_count {
      value = ($feud.impressions_count|first_notnull:0) + 1
    }

    conditional {
      if ($feud.status == "active") {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {impressions_count: $next_count}
        } as $feud
      }
    }

    var.update $next_count {
      value = $feud.impressions_count|first_notnull:0
    }
  }

  response = {impressions_count: $next_count}
  guid = "VyNj5Urn14kzKXMG-dxNv6gXDMo"
}
