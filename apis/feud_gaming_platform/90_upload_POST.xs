// Upload a file and return attachment metadata for item media.
query upload verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    file file
  }

  stack {
    storage.create_attachment {
      value = $input.file
      access = "public"
      filename = "upload"
    } as $attachment
  }

  response = $attachment
}