query "user/update_profile" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    email email?
    text username?
    text first_name?
    text last_name?
    text phone?
    text country_of_residence?
    text address_line1?
    text address_line2?
    text city?
    text state_region?
    text postal_code?
    image profile_picture?
    text bio?
    text about_me?
  }

  stack {
    // Load existing user to preserve attachment fields when input omits them
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $existing_user

    conditional {
      // If profile_picture provided in input, set it; otherwise reuse existing attachment
      if ($input.profile_picture != null) {
        db.edit user {
          field_name = "id"
          field_value = $auth.id
          data = {
            email               : $input.email
            username            : $input.username
            first_name          : $input.first_name
            last_name           : $input.last_name
            phone               : $input.phone
            country_of_residence: $input.country_of_residence
            address_line1       : $input.address_line1
            address_line2       : $input.address_line2
            city                : $input.city
            state_region        : $input.state_region
            postal_code         : $input.postal_code
            profile_picture     : $input.profile_picture
            bio                 : $input.bio
            about_me            : $input.about_me
          }
        } as $user
      } else {
        db.edit user {
          field_name = "id"
          field_value = $auth.id
          data = {
            email               : $input.email
            username            : $input.username
            first_name          : $input.first_name
            last_name           : $input.last_name
            phone               : $input.phone
            country_of_residence: $input.country_of_residence
            address_line1       : $input.address_line1
            address_line2       : $input.address_line2
            city                : $input.city
            state_region        : $input.state_region
            postal_code         : $input.postal_code
            profile_picture     : $existing_user.profile_picture
            bio                 : $input.bio
            about_me            : $input.about_me
          }
        } as $user
      }
    }
  }

  response = $user
}