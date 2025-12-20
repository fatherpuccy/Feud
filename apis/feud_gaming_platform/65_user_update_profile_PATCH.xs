query "user/update_profile" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // The user's profile picture
    image profile_picture?
  
    // The user's biography
    text bio?
  }

  stack {
    db.edit user {
      field_name = "id"
      field_value = $auth.id
      data = {profile_picture: $input.profile_picture, bio: $input.bio}
    } as $user
  }

  response = $user
}