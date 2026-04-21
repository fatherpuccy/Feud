// Upload a file and return attachment metadata for item media.
query upload verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    file file
  }

  stack {
    // Validation is handled client-side; Xano file inputs do not expose .size/.type
  
    storage.create_attachment {
      value = $input.file
      access = "public"
      filename = "upload"
    } as $attachment
  }

  response = $attachment
  guid = "GFrucDnZkvo7wf9q9GjKnMLWM-c"
}