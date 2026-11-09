// The country an IP address is in, from IPinfo Lite, cached so a visitor's
// country is looked up about once a week rather than on every page. Used by
// country-restricted feuds (feud.allowed_countries). See geo/viewer_country.
table ip_country_cache {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text ip filters=trim

    // ISO 3166 alpha-2 code, e.g. "QA". Empty when the IP has no country
    // (private or reserved addresses).
    text country? filters=trim

    timestamp fetched_at
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree|unique", field: [{name: "ip", op: "asc"}]}
  ]
  guid = "BF4oJ78TV-mZ6sS8Ax5B2TdSDzs"
}
