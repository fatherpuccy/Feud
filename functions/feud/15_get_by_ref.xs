// Resolve a feud by slug or id and ensure it has a slug
function "feud/get_by_ref" {
  input {
    // Slug or id reference for the feud
    text ref filters=trim|min:1
  }

  stack {
    db.query feud {
      where = $db.feud.slug == $input.ref
      return = {type: "single"}
    } as $feud
  
    conditional {
      if ($feud == null) {
        db.query feud {
          where = $db.feud.id == $input.ref
          return = {type: "single"}
        } as $feud
      }
    }
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  
    conditional {
      if ($feud.slug == null || $feud.slug == "") {
        var $slug_base {
          value = slugify($feud.title)
        }
      
        db.query feud {
          where = $db.feud.slug == $slug_base && $db.feud.id != $feud.id
          return = {type: "single"}
        } as $slug_conflict
      
        conditional {
          if ($slug_conflict != null) {
            var.update $slug_base {
              value = $slug_base + "-" + $feud.id
            }
          }
        }
      
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {slug: $slug_base}
        } as $feud
      }
    }
  }

  response = $feud
}