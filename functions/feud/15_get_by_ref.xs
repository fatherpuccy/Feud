// Resolve a feud by slug or id and ensure it has a slug
function "feud/get_by_ref" {
  input {
    // Slug or id reference for the feud
    text ref filters=trim|min:1
  }

  stack {
    // Normalize the incoming reference to text so numeric slugs still match
    var $ref_text {
      value = $input.ref|to_text
    }
  
    // Try exact slug match first
    db.query feud {
      where = $db.feud.slug == $ref_text && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
      return = {type: "single"}
    } as $feud
  
    // Fallback: try legacy prefixed slug ("slug-" + ref)
    conditional {
      if ($feud == null) {
        var $prefixed_ref {
          value = "slug-" + $ref_text
        }
      
        db.query feud {
          where = $db.feud.slug == $prefixed_ref && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
          return = {type: "single"}
        } as $feud
      }
    }
  
    // Fallback: if ref itself has prefix, try stripped
    conditional {
      if ($feud == null) {
        var $stripped_ref {
          value = $ref_text
            |replace:{search:"slug-", replace_with:""}
        }
      
        db.query feud {
          where = $db.feud.slug == $stripped_ref && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
          return = {type: "single"}
        } as $feud
      }
    }
  
    // Fallback: try by id, but guard against non-numeric refs to avoid "Not numeric."
    var $ref_id {
      value = null
    }
  
    try_catch {
      try {
        var.update $ref_id {
          value = $ref_text|to_int
        }
      }
    
      catch {
        // leave $ref_id as null when conversion fails
      }
    }
  
    conditional {
      if ($feud == null && $ref_id != null) {
        db.query feud {
          where = $db.feud.id == $ref_id && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
          return = {type: "single"}
        } as $feud
      }
    }
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  
    // Ensure slug exists for legacy rows
    conditional {
      if ($feud.slug == null || $feud.slug == "") {
        // NOTE: empty input {} often fails your parser; pass a dummy optional input if needed
        function.run "feud/generate_slug" {
          input = {_noop: true}
        } as $slug
      
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {slug: $slug}
        } as $feud
      }
    }
  }

  response = $feud
  guid = "DsfzjGYdWJojuMHdl7BxVSp2B1Q"
}