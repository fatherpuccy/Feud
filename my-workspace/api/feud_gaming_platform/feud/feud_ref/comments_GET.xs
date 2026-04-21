// List public Ask the Host comments for a feud.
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
  }

  response = $comments
  guid = "f0xWTytiKmlgGb8tJQWU5SGqAbo"
}