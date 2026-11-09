//  Cleans a host's social media links for their profile: only the known
//  platforms are kept, each through user/clean_link. A platform left blank
//  is "". Shown on the host's feud pages (feud/{ref} seller_public).
function "user/clean_social_links" {
  input {
    json links?
  }

  stack {
    var $links {
      value = $input.links|first_notnull:{}
    }

    function.run "user/clean_link" {
      input = {url: $links.instagram ?? ""}
    } as $instagram

    function.run "user/clean_link" {
      input = {url: $links.tiktok ?? ""}
    } as $tiktok

    function.run "user/clean_link" {
      input = {url: $links.x ?? ""}
    } as $x

    function.run "user/clean_link" {
      input = {url: $links.youtube ?? ""}
    } as $youtube

    function.run "user/clean_link" {
      input = {url: $links.facebook ?? ""}
    } as $facebook

    function.run "user/clean_link" {
      input = {url: $links.snapchat ?? ""}
    } as $snapchat

    function.run "user/clean_link" {
      input = {url: $links.website ?? ""}
    } as $website
  }

  response = {
    instagram: $instagram.url
    tiktok   : $tiktok.url
    x        : $x.url
    youtube  : $youtube.url
    facebook : $facebook.url
    snapchat : $snapchat.url
    website  : $website.url
  }
  guid = "opqLbkJSlsC-ygWSAWGMVtHDULQ"
}
