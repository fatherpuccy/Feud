// Query location records filtered by restaurant_id when provided
query location verb=GET {
  api_group = "charlotte"

  input {
    int restaurant_id?
    int page?
  }

  stack {
    db.query location {
      return = {type: "list", paging: {page: $input.page, per_page: 30}}
    } as $location_records
  }

  response = $location_records
  guid = "P5UcS3FDNV1CgnqW2ICRHoszWIc"
}