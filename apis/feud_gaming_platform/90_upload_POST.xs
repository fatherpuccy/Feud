// Upload a file and return attachment metadata for item media.
query upload verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    file file
  }

  stack {
    var $filename {
      value = $input.file.name|first_notnull:"upload"
    }
  
    storage.create_attachment {
      value = $input.file
      access = "public"
      filename = $filename
    } as $attachment
  }

  response = $attachment
}