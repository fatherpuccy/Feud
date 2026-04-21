// Generate a random slug independent of title
function "feud/generate_slug" {
  input {
  }

  stack {
    // Slug independent of title: just use milliseconds since epoch
    var $slug {
      value = "f-" ~ (("now"|to_timestamp|to_ms)|to_text)
    }
  }

  response = $slug
  guid = "XHgiI8-VuCcrbtuSfecGzLRvboU"
}