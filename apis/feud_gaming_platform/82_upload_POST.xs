// Upload a file and return attachment metadata for item media.
query upload verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    file file
  }

  stack {
    // Enforce a 10 MB upload ceiling (10 * 1024 * 1024 bytes)
    var $max_bytes {
      value = 10485760
    }
  
    precondition ($input.file.size <= $max_bytes) {
      error_type = "inputerror"
      error = "File too large. Maximum allowed size is 10 MB."
    }
  
    // Allow only safe image and video MIME types
    var $allowed_types {
      value = [
        "image/jpeg"
        "image/png"
        "image/gif"
        "image/webp"
        "video/mp4"
        "video/quicktime"
        "video/webm"
      ]
    }
  
    precondition (($allowed_types|filter:$item == $input.file.type|count) > 0) {
      error_type = "inputerror"
      error = "Unsupported file type. Allowed types: JPEG, PNG, GIF, WebP, MP4, MOV, WebM."
    }
  
    storage.create_attachment {
      value = $input.file
      access = "public"
      filename = "upload"
    } as $attachment
  }

  response = $attachment
}