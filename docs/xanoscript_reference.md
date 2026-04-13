# XanoScript Reference (Workspace Copy)

This file stores the XanoScript documentation snippets you provide in chat so they are available in-project while building `.xs` files.

---

## 1) API Primitive Documentation

Source index: https://docs.xano.com/llms.txt

### Introduction

The `API` primitive defines REST endpoints in XanoScript.  
APIs typically:

- Declare API name and HTTP verb
- Accept inputs
- Execute logic in `stack`
- Return a `response`

### Anatomy

General structure:

```xs
// <what this API does>
query <api_name> verb=<VERB> {
  input {
    // inputs
  }

  stack {
    // logic
  }

  response = {
    // return payload
  }

  // optional settings
}
```

Declaration fields:

- `query` (required): declares an API primitive
- `api_name` (required): endpoint path, e.g. `auth/signup`
- `verb` (required): HTTP verb (`GET`, `POST`, `PUT`, etc.)
- `description` (optional): summary comment or setting

### Section 1: Inputs

`input` block declares request fields, types, optionality, and filters:

```xs
input {
  text name?
  email email? filters=trim|lower
  text password?
}
```

Notes:

- `?` means optional
- filters can be chained (`trim|lower`)

### Section 2: Stack

`stack` contains execution logic using Xano functions:

```xs
stack {
  db.get user {
    field_name = "email"
    field_value = $input.email
  } as $user

  precondition ($user == null) {
    error_type = "accessdenied"
    error = "This account is already in use."
  }

  db.add user {
    data = {
      created_at: "now"
      name      : $input.name
      email     : $input.email
      password  : $input.password
    }
  } as $user

  security.create_auth_token {
    table = "user"
    extras = {}
    expiration = 86400
    id = $user.id
  } as $authToken
}
```

### Section 3: Response

`response` defines returned payload:

```xs
response = {authToken: $authToken}
```

### API Settings

Optional root-level API settings:

- `description` (string)
- `auth` (string)
- `tags` (array[string])
- `history` (object; defaults to API-group inheritance)
- `cache` (object)

`cache` fields:

- `ttl` (seconds)
- `input` (bool)
- `auth` (bool)
- `datasource` (bool)
- `ip` (bool)
- `headers` (array[string])
- `env` (array[string])

### Detailed Example (Provided)

```xs
// Signup and retrieve an authentication token
query auth/signup verb=POST {
  input {
    text name?
    email email? filters=trim|lower
    text password?
  }

  stack {
    db.get user {
      field_name = "email"
      field_value = $input.email
    } as $user

    precondition ($user == null) {
      error_type = "accessdenied"
      error = "This account is already in use."
    }

    db.add user {
      data = {
        created_at: "now"
        name      : $input.name
        email     : $input.email
        password  : $input.password
      }
    } as $user

    security.create_auth_token {
      table = "user"
      extras = {}
      expiration = 86400
      id = $user.id
    } as $authToken
  }

  response = {authToken: $authToken}
}
```

---

## 2) Database Primitive Documentation

Source index: https://docs.xano.com/llms.txt

### Introduction

The `table` primitive defines database tables in XanoScript.  
Tables typically:

- Declare table name and description
- Define `schema` fields and data types
- Configure `index` entries
- Define `views`
- Configure settings like `auth` and `tags`

### Anatomy

General structure:

```xs
// <what this table stores>
table <table_name> {
  auth = true

  schema {
    // fields
  }

  index = [
    // indexes
  ]

  views = {
    // views
  }

  // optional settings
}
```

Declaration fields:

- `table` (required): declares a table primitive
- `table_name` (required): table name (e.g., `user`, `product`)
- `description` (optional): comment or description field
- `auth` (optional): enables auth behavior for that table when `true`

### Section 1: Schema

`schema` defines table fields, types, defaults, and filters:

```xs
schema {
  int id
  timestamp created_at?=now
  text name filters=trim
  email? email filters=trim|lower
  password? password filters=min:8|minAlpha:1|minDigit:1
  timestamp? last_login?
}
```

Important:

- Schema must start with primary key field:
  - `int id` or
  - `uuid id`
- Primary key type cannot be changed later

### Section 2: Indexes

`index` defines primary/secondary indexes and constraints:

```xs
index = [
  {type: "primary", field: [{name: "id"}]}
  {type: "btree", field: [{name: "created_at", op: "desc"}]}
  {type: "btree|unique", field: [{name: "email", op: "asc"}]}
]
```

Common index types:

- `primary`
- `btree`
- `gin`
- `unique` (typically combined as `btree|unique`)

### Section 3: Views

`views` controls data presentation/access:

```xs
views = {
  sanitized_user_info: {
    alias: "sql_userinfo"
    hide : ["password", "id"]
    sort : {id: "asc"}
    id   : "1dca1ee2-9997-4fed-9d03-276bd6d68593"
  }
}
```

Uses:

- hide sensitive fields
- set aliases
- define default sorting
- shape visibility for consumers

### Table Settings

Optional root-level settings:

- `tags` (array[string]): categorize tables

### Field Types and Modifiers

Field modifier patterns:

- `<field_name>`: required, not nullable
- `<field_name>?`: optional
- `?<field_name>?`: required but nullable
- `?<field_name>`: required and nullable
- `<field_name>?=<value>`: optional with default

Filter examples:

```xs
email ?email filters=trim|lower
password ?password filters=min:8|minAlpha:1|minDigit:1
```

Filter categories:

- Validation: `min`, `max`, `minAlpha`, `minDigit`, `pattern`
- Transformation: `trim`, `lower`, `upper`
- Character allowlist: `alphaOk`, `digitOk`, `ok:chars`
- Restriction: `startsWith`, `prevent`

Field properties block example:

```xs
int[] users_photos? {
  table = "photo"
}
```

Common properties:

- `table`
- `description`

Multi-field index example:

```xs
{
  type : "btree"
  field: [{name: "name", op: "asc"}, {name: "email", op: "asc"}]
}
```

### Detailed Example (Provided)

```xs
// Contains basic user account information
table user {
  auth = true
  
  schema {
    int id
    timestamp created_at?=now
    text name filters=trim
    email? email filters=trim|lower
    password? password filters=min:8|minAlpha:1|minDigit:1
    timestamp? last_login?
    int[] users_photos? {
      table = "photo"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree|unique", field: [{name: "email", op: "asc"}]}
    {
      type : "btree"
      field: [{name: "name", op: "asc"}, {name: "email", op: "asc"}]
    }
  ]

  views = {
    sanitized_user_info: {
      alias: "sql_userinfo"
      hide : ["password", "id"]
      sort : {id: "asc"}
      id   : "1dca1ee2-9997-4fed-9d03-276bd6d68593"
    }
  }

  tags = ["user data"]
}
```

## 3) Function Primitive Documentation

Source index: https://docs.xano.com/llms.txt

### Introduction

The `Custom Functions` primitive defines reusable logic in XanoScript.  
Custom Functions typically:

- Declare function name and description
- Accept inputs
- Execute logic in `stack`
- Optionally return a response

### Anatomy

General structure:

```xs
// <what this function does>
function <folder>/<function_name> {
  input {
    // inputs
  }

  stack {
    // logic
  }

  response = <value_or_object>

  // optional settings
}
```

Declaration fields:

- `function` (required): declares a Custom Function primitive
- `api_name` / function path (required): unique function path (can include folders), e.g. `utilities/create_camel_case_slug`
- `description` (optional): summary comment or setting

### Section 1: Inputs

`input` defines values passed into the function, including optionality and filters:

```xs
input {
  text slug
  text optional_value?
  email email? filters=trim|lower
}
```

### Section 2: Stack

`stack` contains function logic, using standard Xano function blocks:

```xs
stack {
  var $words_array {
    value = "/[^a-zA-Z0-9s]/"|regex_replace:"":$input.text|to_lower|split:" "|filter:"return $this != '';"
  }

  var $camel_case_slug {
    value = ""
  }

  conditional {
    if (($words_array|count) > 0) {
      var.update $camel_case_slug {
        value = $words_array|first
      }
    }
  }

  var $words_array_sliced {
    value = ($words_array|count) > 1 ? ($words_array|slice:1:-1) : []
  }

  foreach ($words_array_sliced) {
    each as $word {
      text.append $camel_case_slug {
        value = $word|capitalize
      }
    }
  }
}
```

### Section 3: Response

Custom Functions can return a result from computed variables:

```xs
response = $camel_case_slug
```

or

```xs
response {
  value = $camel_case_slug
}
```

### Custom Function Settings

Optional root-level settings:

- `description` (string)
- `tags` (array[string])
- `history` (object, e.g. `{inherit: true}`)
- `cache` (object)

`cache` fields:

- `ttl` (seconds)
- `input` (bool)
- `auth` (bool)
- `datasource` (bool)
- `ip` (bool)
- `headers` (array[string])
- `env` (array[string])

### Detailed Example (Provided)

```xs
function utilities/create_camel_case_slug {
  description = "Converts text into a camelCase slug."

  input {
    text text {
      description = "The input text to be converted into a camelCase slug."
    }
  }

  stack {
    var $words_array {
      value = "/[^a-zA-Z0-9s]/"|regex_replace:"":$input.text|to_lower|split:" "|filter:"return $this != '';"
    }

    var $camel_case_slug {
      value = ""
    }

    conditional {
      if (($words_array|count) > 0) {
        var.update $camel_case_slug {
          value = $words_array|first
        }
      }
    }

    var $words_array_sliced {
      value = ($words_array|count) > 1 ? ($words_array|slice:1:-1) : []
    }

    foreach ($words_array_sliced) {
      each as $word {
        text.append $camel_case_slug {
          value = $word|capitalize
        }
      }
    }
  }

  response = $camel_case_slug

  tags = ["utility functions"]
}
```

## 4) Task Primitive Documentation

Source index: https://docs.xano.com/llms.txt

### Introduction

`task` defines Background Tasks in XanoScript for scheduled execution.  
Background tasks:

- Run independently of API requests
- Are ideal for recurring jobs (cleanup, notifications, re-engagement)
- Do not take inputs
- Do not return responses

### Anatomy

General structure:

```xs
// <what this task does>
task <task_name> {
  active = false
  datasource = "test"

  stack {
    // logic
  }

  schedule = [{
    starts_on: YYYY-MM-DD HH:MM:SS+TZ
    freq     : <seconds>
    ends_on  : YYYY-MM-DD HH:MM:SS+TZ
  }]

  // optional settings
}
```

Declaration fields:

- `task` (required): declares a background task
- `task_name` (required): unique task name, e.g. `reengage_users`
- `description` (optional): summary (or `//` comment above block)
- `active` (optional): enable/disable task
- `datasource` (optional): datasource for task execution

### Section 1: Stack

`stack` contains logic executed when schedule triggers:

```xs
stack {
  db.query user {
    search = $db.user.last_login <= ("now"|timestamp_subtract_months:1)
    return = {type: "list"}
  } as $user1

  foreach ($user1) {
    each as $item {
      util.send_email {
        api_key = "abc123"
        service_provider = "resend"
        subject = "Hey, where'd you go?"
        message = "We noticed you haven't logged in for a while. Come back and give us another shot?"
        to = $item.email
        bcc = []
        cc = []
        from = "admin@myapp.com"
        reply_to = ""
        scheduled_at = ""
      } as $x1
    }
  }
}
```

### Section 2: Schedule

`schedule` defines one or more task events:

```xs
schedule = [{
  starts_on: 2025-10-01 06:00:00+0000
  freq     : 604800
  ends_on  : 2025-10-26 19:51:05+0000
}]
```

Notes:

- `starts_on` format: `YYYY-MM-DD HH:MM:SS+TZ`
- `freq` is in seconds
- `ends_on` optional; if omitted, runs indefinitely

### Section 3: Settings

Optional root-level settings:

- `description` (string)
- `tags` (array[string])
- `history` (object, e.g. `{inherit: true}`)

### Detailed Example (Provided)

```xs
// Looks at the user table for users that haven't logged in for the last 30 days or more, and sends them an email trying to reengage them with the platform.
task reengage_users {
  active = false
  datasource = "test"

  stack {
    db.query user {
      search = $db.user.last_login <= ("now"|timestamp_subtract_months:1)
      return = {type: "list"}
    } as $user1
  
    foreach ($user1) {
      each as $item {
        util.send_email {
          api_key = "abc123"
          service_provider = "resend"
          subject = "Hey, where'd you go?"
          message = "We noticed you haven't logged in for a while. Come back and give us another shot?"
          to = $item.email
          bcc = []
          cc = []
          from = "admin@myapp.com"
          reply_to = ""
          scheduled_at = ""
        } as $x1
      }
    }
  }

  schedule = [{
    starts_on: 2025-10-01 06:00:00+0000
    freq     : 604800
    ends_on  : 2025-10-26 19:51:05+0000
  }]

  tags = ["user actions", "retention"]
}
```

## 5) Timestamp Filters Documentation

Source: https://docs.xano.com/the-function-stack/filters/timestamp

### Key Concept

Xano stores timestamps as **Unix epoch in milliseconds** (not seconds). For example, `1604959474000` represents `11/09/2020 @ 10:04pm (UTC)`.

The expression `"now"|to_timestamp` returns the current time as epoch milliseconds. Relative time strings like `"now"`, `"yesterday"`, `"+7 days"` follow [PHP relative time formats](https://www.php.net/manual/en/datetime.formats.php#datetime.formats.relative).

### Available Timestamp Filters

#### `to_timestamp`

Converts text expressions (e.g., `"now"`, `"yesterday"`, `"+7 days"`) into a Unix timestamp in milliseconds.

```xs
var $now {
  value = "now"|to_timestamp
}
```

#### `add_secs_to_timestamp`

Add seconds to a timestamp. Negative values are OK for subtraction.

- **Primary value**: The original timestamp (epoch in milliseconds)
- **seconds**: The number of seconds to add (can be negative)

| Input | Seconds | Output |
|---|---|---|
| 1698710400000 | 30 | 1698710430000 |
| 1698710400000 | -60 | 1698710340000 |
| 1698710400000 | 3600 | 1698714000000 |

```xs
// Subtract 60 seconds from current time
var $cutoff {
  value = "now"|to_timestamp|add_secs_to_timestamp:-60
}

// Using a variable for dynamic subtraction
var $neg_window {
  value = 0 - $input.window_seconds
}

var $cutoff {
  value = "now"|to_timestamp|add_secs_to_timestamp:$neg_window
}
```

#### `add_ms_to_timestamp`

Add milliseconds to a timestamp. Negative values are OK.

- **Primary value**: The original timestamp (epoch in milliseconds)
- **milliseconds**: The number of milliseconds to add (can be negative)

| Input | Milliseconds | Output |
|---|---|---|
| 1698710400000 | 500 | 1698710400500 |
| 1698710400000 | -250 | 1698710399750 |
| 1698710400000 | 1500 | 1698710401500 |

```xs
var $adjusted {
  value = $my_timestamp|add_ms_to_timestamp:500
}
```

#### `transform_timestamp`

Applies a relative transformation to a timestamp using human-readable expressions like `"-7 days"`, `"last Monday"`, `"first day of this month"`.

- **Primary value**: The reference timestamp (epoch in milliseconds)
- **format**: A string describing the relative transformation
- **timezone**: The timezone for the result

| Input | Format | Output |
|---|---|---|
| 1698710400000 | "-7 days" | 1698105600000 |

```xs
var $one_week_ago {
  value = "now"|to_timestamp|transform_timestamp:"-7 days"
}
```

#### `format_timestamp`

Converts a timestamp into a human-readable formatted date string. Uses [PHP DateTime::format syntax](https://www.php.net/manual/en/datetime.format.php).

- **Primary value**: The timestamp (epoch in milliseconds)
- **format**: PHP DateTime format string (e.g., `"Y-m-d H:i:s"`)
- **timezone**: Target timezone (e.g., `"America/New_York"`)

| Input | Format | Output |
|---|---|---|
| 1698710400000 | "Y-m-d" | "2023-10-31" |
| 1698710400000 | "M j, Y h:i A" | "Oct 31, 2023 12:00 AM" |
| 1698710400000 | "l, F j, Y" | "Tuesday, October 31, 2023" |

```xs
var $formatted {
  value = $my_timestamp|format_timestamp:"Y-m-d H:i:s":"America/New_York"
}
```

#### `parse_timestamp`

Parses a date/time string into an epoch millisecond timestamp (UTC).

- **Primary value**: The date/time string to parse (e.g., `"2023-10-31 14:30:00"`)
- **format**: PHP DateTime::createFromFormat string
- **timezone**: The timezone to interpret the input string in

| Input | Format | Output |
|---|---|---|
| "10/31/2023" | m/d/Y | 1698777018000 |
| "October 31, 2023 2:30 PM" | F j, Y g:i A | 1698762600000 |
| "2023-10-31 14:30:15" | Y-m-d H:i:s | 1698762615000 |

```xs
var $parsed {
  value = "2023-10-31 14:30:15"|parse_timestamp:"Y-m-d H:i:s":"UTC"
}
```

### Additional Timestamp Component Filters

- `timestamp_week` — Extracts the week number
- `timestamp_year` — Extracts the year
- `timestamp_day_of_year` — Gets the day of the year
- `timestamp_day_of_week` — Gets the day of the week
- `timestamp_epoch_day` — Returns the number of days since Unix Epoch
- `timestamp_epoch_hour` — Returns the total hours since Unix Epoch

### Common Patterns

```xs
// Get current time in milliseconds
var $now {
  value = "now"|to_timestamp
}

// Subtract N seconds (e.g., for rate limiting window)
var $cutoff {
  value = "now"|to_timestamp|add_secs_to_timestamp:(0 - $seconds)
}

// Compare timestamps in db.query
db.query my_table {
  where = $db.my_table.created_at >= $cutoff
  return = {type: "count"}
} as $count

// Format for display
var $display {
  value = $record.created_at|format_timestamp:"M j, Y h:i A":"UTC"
}
```

### Important Notes

- **All timestamps in Xano are epoch milliseconds**, not seconds
- `to_timestamp` converts relative strings (`"now"`, `"+7 days"`) to epoch ms
- `add_secs_to_timestamp` takes **seconds** (not ms) as the adjustment value
- `add_ms_to_timestamp` takes **milliseconds** as the adjustment value
- Use negative values for subtraction with both `add_secs_to_timestamp` and `add_ms_to_timestamp`
- **Invalid filter names** (do NOT use): `add_seconds_to_timestamp`, `timestamp_subtract`, `from_ms`
