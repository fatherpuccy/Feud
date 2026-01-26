query "user/update_profile" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Core account fields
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
  
    // Optional profile fields
    image profile_picture?

    text bio?
    // Freeform about/bio text stored in user.about_me
    text about_me?
  }

  stack {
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
  }

  response = $user
}