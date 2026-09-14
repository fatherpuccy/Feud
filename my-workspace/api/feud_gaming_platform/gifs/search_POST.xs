// GIF search for the comment section. Proxied through Xano so the Giphy key never
// reaches the browser; only registered players can search, so outsiders can't
// spend the quota. An empty query returns trending GIFs.
query "gifs/search" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
    text q? filters=trim|max:50
    int offset?=0 filters=min:0|max:500
  }

  stack {
    function.run "comments/resolve_player" {
      input = {
        feud_id     : $input.feud_id
        player_id   : $input.player_id
        player_token: $input.player_token
      }
    } as $player

    function.run "utils/rate_limit_check" {
      input = {
        key           : "gif_search:" ~ $player.id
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
  guid = "sF_PsmoaeDVcASBfHl_d0uXUEZ8"
}
