// Updates the authenticated user's profile details including profile picture.
query "user/update_profile" verb=PATCH {
  api_group = "Authentication"
  auth = "user"

  input {
    text username? filters=trim
    email email? filters=trim|lower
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
    text bio? filters=trim
    json profile_picture?
    bool delete_profile_picture?
    json cover_picture?
  
    // A host's social media pages ({instagram, tiktok, x, youtube, facebook,
    // snapchat, website}). Replaces the saved set when sent; left alone when
    // omitted.
    json social_links?
  }

  stack {
    // An omitted json input arrives as {}, not null, so "was it sent" is
    // asked of utils/json_input_sent instead of checked with != null.
    // Otherwise saving one field wipes the others.
    function.run "utils/json_input_sent" {
      input = {value: $input.profile_picture}
    } as $profile_picture_sent
    
    function.run "utils/json_input_sent" {
      input = {value: $input.cover_picture}
    } as $cover_picture_sent
    
    function.run "utils/json_input_sent" {
      input = {value: $input.social_links}
    } as $social_links_sent
    
    db.get user {
      field_name = "id"
      field_value = $auth.id
      output = [
        "id"
        "username"
        "email"
        "first_name"
        "last_name"
        "phone"
        "country_of_residence"
        "address_line1"
        "address_line2"
        "city"
        "state_region"
        "postal_code"
        "about_me"
        "profile_picture"
        "cover_picture"
        "social_links"
      ]
    } as $existing_user
  
    var $next_username {
      value = $input.username
        |first_notempty:$existing_user.username
    }
  
    var $next_email {
      value = $input.email
        |first_notempty:$existing_user.email
    }
  
    conditional {
      if ($next_username != $existing_user.username) {
        db.get user {
          field_name = "username"
          field_value = $next_username
        } as $username_owner
      
        precondition ($username_owner == null || $username_owner.id == $auth.id) {
          error_type = "inputerror"
          error = "This username is already in use."
        }
      }
    }
  
    conditional {
      if ($next_email != $existing_user.email) {
        db.get user {
          field_name = "email"
          field_value = $next_email
        } as $email_owner
      
        precondition ($email_owner == null || $email_owner.id == $auth.id) {
          error_type = "inputerror"
          error = "This email is already in use."
        }
      }
    }
  
    // Determine the profile picture value
    // If delete_profile_picture is true, set to null
    // Otherwise use input or existing value
    var $final_profile_picture {
      value = $existing_user.profile_picture
    }
  
    conditional {
      if ($input.delete_profile_picture) {
        var.update $final_profile_picture {
          value = null
        }
      }
    }
  
    conditional {
      if ($input.delete_profile_picture != true && $profile_picture_sent.sent) {
        var.update $final_profile_picture {
          value = $input.profile_picture
        }
      }
    }
  
    // Determine the cover picture value — explicit conditional mirrors profile_picture logic
    var $final_cover_picture {
      value = $existing_user.cover_picture
    }
  
    conditional {
      if ($cover_picture_sent.sent) {
        var.update $final_cover_picture {
          value = $input.cover_picture
        }
      }
    }
  
    var $final_social_links {
      value = $existing_user.social_links
    }
  
    conditional {
      if ($social_links_sent.sent) {
        function.run "user/clean_social_links" {
          input = {links: $input.social_links}
        } as $cleaned_links
      
        var.update $final_social_links {
          value = $cleaned_links
        }
      }
    }
  
    db.edit user {
      field_name = "id"
      field_value = $auth.id
      data = {
        username            : $next_username
        email               : $next_email
        first_name          : $input.first_name|first_notempty:$existing_user.first_name
        last_name           : $input.last_name|first_notempty:$existing_user.last_name
        phone               : $input.phone|first_notempty:$existing_user.phone
        country_of_residence: $input.country_of_residence|first_notempty:$existing_user.country_of_residence
        address_line1       : $input.address_line1|first_notempty:$existing_user.address_line1
        address_line2       : $input.address_line2|first_notempty:$existing_user.address_line2
        city                : $input.city|first_notempty:$existing_user.city
        state_region        : $input.state_region|first_notempty:$existing_user.state_region
        postal_code         : $input.postal_code|first_notempty:$existing_user.postal_code
        about_me            : $input.about_me|first_notempty:$input.bio|first_notempty:$existing_user.about_me
        profile_picture     : $final_profile_picture
        cover_picture       : $final_cover_picture
        social_links        : $final_social_links
      }
    } as $user
  }

  response = $user
  guid = "NlEWQHvqx1IwGeuKxiulu9QTTRI"
}