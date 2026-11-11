// GIF search for the comment section, as the Feud host. Same as gifs/search,
// but authenticated as the host's user account instead of a player session:
// only the host of this Feud can search, so outsiders can't spend the Giphy
// quota. An empty query returns trending GIFs.
query "gifs/search/host" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id filters=min:1
    text q? filters=trim|max:50
    int offset?=0 filters=min:0|max:500
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }

    precondition ($feud.user_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the host of this Feud can search GIFs as the host."
    }

    function.run "utils/rate_limit_check" {
      input = {
        key           : "gif_search_host:" ~ $auth.id
        max_requests  : 30
        window_seconds: 60
      }
    } as $search_check

    var $q {
      value = $input.q|first_notnull:""
    }

    var $endpoint {
      value = ($q|strlen) > 0 ? "https://api.giphy.com/v1/gifs/search" : "https://api.giphy.com/v1/gifs/trending"
    }

    try_catch {
      try {
        api.request {
          url = $endpoint
          method = "GET"
          params = {
            api_key: $env.GIPHY_API_KEY
            q      : $q
            limit  : 24
            offset : $input.offset
            rating : "pg-13"
            lang   : "en"
          }

          headers = []|push:"Accept: application/json"
          timeout = 15
        } as $giphy

        precondition ($giphy.response.status >= 200 && $giphy.response.status < 300) {
          error_type = "inputerror"
          error = "GIF search is unavailable right now."
        }
      }

      catch {
        throw {
          name = "ServiceUnavailable"
          value = "GIF search is unavailable right now."
        }
      }
    }

    var $items {
      value = []
    }

    foreach ($giphy.response.result.data ?? []) {
      each as $gif {
        array.push $items {
          value = {
            id         : $gif.id
            title      : $gif.title
            url        : $gif.images.fixed_width.url
            preview_url: $gif.images.fixed_width_still.url
            width      : ($gif.images.fixed_width.width|first_notnull:"0")|to_int
            height     : ($gif.images.fixed_width.height|first_notnull:"0")|to_int
          }
        }
      }
    }
  }

  response = {items: $items}
  guid = "89cA5ATQ8XvZAo6G6wMcdHmb1Hw"
}
