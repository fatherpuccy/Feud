// Updates the authenticated user's profile details (text fields only).
query "user/update_profile" verb=PATCH {
  api_group = "Authentication"
  auth = "user"

  input {
    text email? filters=trim
    text username? filters=trim
    text first_name? filters=trim
    text last_name? filters=trim
    text phone? filters=trim
    text country_of_residence? filters=trim
    text address_line1? filters=trim
    text address_line2? filters=trim
    text city? filters=trim
    text state_region? filters=trim
    text postal_code? filters=trim
    text about_me? filters=trim
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $existing_user
  
    db.edit user {
      field_name = "id"
      field_value = $auth.id
      data = {
        email               : $input.email|first_notnull:$existing_user.email
        username            : $input.username|first_notnull:$existing_user.username
        first_name          : $input.first_name|first_notnull:$existing_user.first_name
        last_name           : $input.last_name|first_notnull:$existing_user.last_name
        phone               : $input.phone|first_notnull:$existing_user.phone
        country_of_residence: $input.country_of_residence|first_notnull:$existing_user.country_of_residence
        address_line1       : $input.address_line1|first_notnull:$existing_user.address_line1
        address_line2       : $input.address_line2|first_notnull:$existing_user.address_line2
        city                : $input.city|first_notnull:$existing_user.city
        state_region        : $input.state_region|first_notnull:$existing_user.state_region
        postal_code         : $input.postal_code|first_notnull:$existing_user.postal_code
        about_me            : $input.about_me|first_notnull:$existing_user.about_me
      }
    } as $user
  }

  response = $user
}