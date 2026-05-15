// List public Ask the Host comments for a feud, including any player follow-ups.
query "feud/{feud_ref}/comments" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    text feud_ref filters=trim|min:1
    int page?=1 filters=min:1
    int per_page?=50 filters=min:1|max:100
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    db.query feud_comment {
      where = $db.feud_comment.feud_id == $feud.id
      sort = {feud_comment.created_at: "desc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $comments
  
    // Fetch all follow-ups for this feud in one query
    db.query feud_comment_followup {
      where = $db.feud_comment_followup.feud_id == $feud.id
      sort = {feud_comment_followup.created_at: "asc"}
      return = {type: "list"}
    } as $all_followups
  
    // Attach follow-ups to their parent comments
    var $items {
      value = []
    }
  
    foreach ($comments.items) {
      each as $comment {
        var $comment_followups {
          value = []
        }
      
        foreach ($all_followups) {
          each as $fu {
            conditional {
              if ($fu.feud_comment_id == $comment.id) {
                array.push $comment_followups {
                  value = $fu
                }
              }
            }
          }
        }
      
        var $comment_with_followups {
          value = $comment
            |set:"followups":$comment_followups
        }
      
        array.push $items {
          value = $comment_with_followups
        }
      }
    }
  
    var $result {
      value = $comments|set:"items":$items
    }
  }

  response = $result
  guid = "ThBFTOfZ10TZL_5Trt3QBEG3Hfc"
}