# ZeptoMail Email Sending API Reference

**Purpose:** ZeptoMail is used for sending transactional emails (welcome emails, password resets, OTPs, order confirmations, etc.). It is NOT for bulk/promotional emails.

---

## API Endpoint

**URL:** `https://api.zeptomail.com/v1.1/email`

**Method:** `POST`

**Content-Type:** `application/json`

---

## Authentication

### Authorization Header Format

```
Authorization: zoho-enczapikey <send_mail_token>
```

### How to Get Send Mail Token

1. Log in to your ZeptoMail account
2. Select the Agent you want to use
3. Navigate to **SMTP/API** tab
4. Go to **Setup Details** page
5. Copy the **Send Mail Token** from the **API** tab
6. You can use the default token or generate a new one

**Important:** Store your Send Mail Token securely in environment variables (e.g., `$env.ZEPTO_API_KEY`)

---

## API Limits & Constraints

### Payload Limits

| Limit | Value | Notes |
|-------|-------|-------|
| **Email Body Size** | 25 MB | Total size of htmlbody + textbody combined |
| **Individual Attachment Size** | 10 MB | Per file maximum |
| **Total Attachments Size** | 25 MB | All attachments combined |
| **Recipients Per Request** | 50 | Max `to` + `cc` + `bcc` combined |
| **Subject Line Length** | 1000 characters | Recommended max: 50-60 chars for readability |
| **Email Address Length** | 254 characters | RFC 5321 standard |

### Rate Limiting

- **Default Rate:** Depends on your ZeptoMail plan
- **Type:** Typically per-second throttling
- **Recommended:** Implement exponential backoff for transient failures (5xx errors)
- **Check your account dashboard** for specific rate limits

### Timeouts

- **API Response Time:** ~5-10 seconds typically
- **Recommended Timeout:** Set to 30 seconds in HTTP client
- **Retry Failed Requests:** After 5xx errors with exponential backoff

---

## Request Body Structure

### Required Fields (marked with *)

#### `from*` (JSON Object)
The sender's email address. Must be a verified domain in your Agent.

**Structure:**
```json
{
  "from": {
    "address": "noreply@feud.com",
    "name": "FEUD Team"
  }
}
```

**Fields:**
- `address` (String): Valid email address with a verified domain
- `name` (String): Sender's display name

---

#### `to*` (JSON Array)
Primary recipient(s). Each recipient is a JSON object with email_address.

**Structure:**
```json
{
  "to": [
    {
      "email_address": {
        "address": "winner@example.com",
        "name": "John Doe"
      }
    }
  ]
}
```

**Fields:**
- `email_address` (Object):
  - `address` (String): Recipient's email address
  - `name` (String): Recipient's display name

---

#### `subject*` (String)
The email subject line.

**Example:**
```json
{
  "subject": "📦 Your FEUD prize has been shipped!"
}
```

---

#### `htmlbody` OR `textbody*` (String)
Email body content. You must provide **at least one** of:
- `htmlbody`: HTML formatted email body
- `textbody`: Plain text email body
- Both can be included for email clients without HTML support

**HTML Example:**
```json
{
  "htmlbody": "<p>Hi John,</p><p>Your order has been confirmed.</p>"
}
```

**Text Example:**
```json
{
  "textbody": "Hi John,\n\nYour order has been confirmed."
}
```

---

### Optional Fields

#### `cc` (JSON Array)
Carbon copy recipients (same email_address format as `to`).

```json
{
  "cc": [
    {
      "email_address": {
        "address": "cc@example.com",
        "name": "CC Person"
      }
    }
  ]
}
```

---

#### `bcc` (JSON Array)
Blind carbon copy recipients (same email_address format as `to`).

```json
{
  "bcc": [
    {
      "email_address": {
        "address": "bcc@example.com",
        "name": "BCC Person"
      }
    }
  ]
}
```

---

#### `track_clicks` (Boolean)
Enable/disable click tracking in the email.

- `true`: Enable email click tracking
- `false`: Disable email click tracking (default)

```json
{
  "track_clicks": true
}
```

---

#### `track_opens` (Boolean)
Enable/disable open tracking in the email.

- `true`: Enable email open tracking
- `false`: Disable email open tracking (default)

```json
{
  "track_opens": false
}
```

---

#### `client_reference` (String)
Internal identifier to track a particular transaction. Useful for logging and auditing.

```json
{
  "client_reference": "order-12345-recipient-789"
}
```

---

#### `mime_headers` (JSON Object)
Additional custom headers for email reference.

```json
{
  "mime_headers": {
    "X-Custom-Header": "custom-value"
  }
}
```

---

#### `attachments` (JSON Array)
Add file attachments to the email.

**Structure:**
```json
{
  "attachments": [
    {
      "content": "base64_encoded_file_content",
      "mime_type": "application/pdf",
      "name": "invoice.pdf"
    },
    {
      "file_cache_key": "unique_file_cache_key",
      "mime_type": "image/png",
      "name": "logo.png"
    }
  ]
}
```

**Fields:**
- `content` (String): Base64 encoded file content
- `mime_type` (String): Attachment content type (e.g., `text/plain`, `image/jpg`, `application/pdf`)
- `name` (String): File name to display
- `file_cache_key` (String): Alternative to content - use file from File Cache section

**Supported formats:** [Check ZeptoMail unsupported formats documentation](https://www.zoho.com/zeptomail/help/file-cache.html)

---

#### `inline_images` (JSON Array)
Embed images within the email body using Content IDs (CIDs).

**Structure:**
```json
{
  "inline_images": [
    {
      "content": "base64_encoded_image",
      "mime_type": "image/png",
      "cid": "logo-image"
    }
  ]
}
```

**Fields:**
- `content` (String): Base64 encoded image content
- `mime_type` (String): Image content type (e.g., `image/png`, `image/jpg`)
- `cid` (String): Content ID - reference in HTML with `<img src="cid:logo-image" />`
- `file_cache_key` (String): Alternative to content

**Usage in HTML:**
```html
<img src="cid:logo-image" alt="Logo" />
```

---

## Complete Example Request Payload

```json
{
  "from": {
    "address": "noreply@feud.com",
    "name": "FEUD Team"
  },
  "to": [
    {
      "email_address": {
        "address": "winner@example.com",
        "name": "John Doe"
      }
    }
  ],
  "subject": "📦 Your FEUD prize has been shipped!",
  "htmlbody": "<p>Hi John Doe,</p><p>Great news! Your prize for <strong>Gaming Championship</strong> has been shipped.</p><p><strong>Carrier:</strong> FedEx<br><strong>Tracking Number:</strong> 1234567890</p><p>Best,<br>The FEUD Team</p>",
  "textbody": "Hi John Doe,\n\nGreat news! Your prize for Gaming Championship has been shipped.\n\nCarrier: FedEx\nTracking Number: 1234567890\n\nBest,\nThe FEUD Team",
  "track_opens": true,
  "track_clicks": false,
  "client_reference": "feud-order-12345"
}
```

---

## Success Response

### HTTP Status Code
- `2xx` (Success)

### Response Structure

```json
{
  "data": {
    "code": "SENT",
    "message": "Email sent successfully",
    "additional_info": {
      "campaign_id": "xxx",
      "email_token": "xxx"
    }
  },
  "object": "email",
  "request_id": "unique-request-id"
}
```

**Fields:**
- `code` (String): Success code (e.g., "SENT")
- `message` (String): Success message
- `additional_info` (Object): Additional metadata about the sent email
- `request_id` (String): Unique ID for tracking this request

---

## Failure Response

### HTTP Status Codes
- `4xx`: User action needed - fix the error in your request
- `5xx`: ZeptoMail issue - error on their end

### Response Structure

```json
{
  "error": {
    "code": "INVALID_REQUESTBODY",
    "message": "Invalid request body",
    "details": [
      {
        "code": "INVALID_EMAIL_ADDRESS",
        "message": "Invalid email address format",
        "target": "to[0].email_address.address"
      }
    ],
    "request_id": "unique-request-id"
  }
}
```

**Fields:**
- `code` (String): Error code
- `message` (String): Error description
- `details` (Array): Detailed error information per field
  - `code`: Specific error code
  - `message`: What went wrong
  - `target`: Which field caused the error
- `request_id` (String): Unique ID for tracking

---

## Common Error Codes

| Error Code | Description |
|---|---|
| `INVALID_REQUEST` | Malformed request |
| `INVALID_REQUESTBODY` | Invalid JSON structure |
| `INVALID_EMAIL_ADDRESS` | Email address format is invalid |
| `MISSING_FROM_ADDRESS` | Missing `from` field |
| `MISSING_TO_ADDRESS` | Missing `to` field |
| `MISSING_SUBJECT` | Missing `subject` field |
| `MISSING_BODY` | Missing both `htmlbody` and `textbody` |
| `UNAUTHORIZED` | Invalid API key or authentication token |
| `FORBIDDEN` | Access denied (domain not verified) |
| `UNVERIFIED_DOMAIN` | Sender domain not verified in Agent |
| `INVALID_ATTACHMENT` | Unsupported file format or corrupt data |

For complete error codes: [ZeptoMail Error Codes](https://www.zoho.com/zeptomail/help/api/error-codes.html)

---

## Email Content Guidelines

### Subject Line Best Practices

1. **Length:** Keep 50-60 characters for optimal display across devices
2. **Emoji Usage:** 
   - ✅ Safe: Shipping (📦), Success (✅), Alert (⚠️)
   - ❌ Avoid: Multiple emojis, emojis that may not render on all clients
3. **Avoid Spam Triggers:**
   - Excessive exclamation marks: "FREE!!!" or "ACT NOW!!!!"
   - ALL CAPS words: "URGENT" or "LIMITED TIME"
   - Suspicious words: "guarantee", "no credit card", "risk free"
4. **Personalization:** Include recipient name or order number when possible
   - Example: "John, Your FEUD prize is on its way! 📦"

### HTML Email Best Practices

1. **Use Inline Styles:**
   - ✅ `<p style="color: #333; font-size: 14px;">`
   - ❌ Avoid external stylesheets (not supported by all clients)

2. **Table-Based Layouts:**
   - Use `<table>` elements for complex layouts
   - Set explicit widths: `<table width="600" cellpadding="0" cellspacing="0">`
   - Improves compatibility with older email clients

3. **Image Guidelines:**
   - Always include `alt` attribute: `<img alt="Product" />`
   - Set explicit dimensions: `<img width="300" height="200" />`
   - Use web-safe image formats: PNG, JPG, GIF
   - Consider dark mode compatibility

4. **Link Handling:**
   - Use full absolute URLs: `https://example.com/page`
   - Track clicks with ZeptoMail: Set `track_clicks: true`
   - Avoid JavaScript in links (not supported in email)

5. **Color & Contrast:**
   - Use sufficient contrast for readability
   - Test colors in dark mode
   - Avoid relying on color alone to convey meaning

6. **Font Stack:**
   ```html
   <p style="font-family: Arial, Helvetica, sans-serif; font-size: 14px;">
   ```

### Plain Text Email Best Practices

1. **Line Length:** Keep lines under 80 characters for readability
2. **Formatting:** Use `---` for dividers, `*` for bullet points
3. **Links:** Include full URLs - they should be clickable
4. **Whitespace:** Use blank lines to separate sections
5. **Avoid:** HTML tags, special formatting (won't work in plain text)

### Content Best Practices

1. **Call-to-Action (CTA):**
   - Clear and actionable: "Confirm Receipt" not "Click Here"
   - Limit to 1-2 CTAs per email
   - Include expiration time if applicable

2. **Unsubscribe Compliance:**
   - Include unsubscribe link in transactional emails (legal requirement)
   - Use: `<a href="{unsubscribe_link}">Unsubscribe</a>`

3. **Sender Identification:**
   - Always use a recognizable sender name
   - Include company name or brand
   - Example: "noreply+FEUD <noreply@feud.com>"

4. **Avoid Spam Triggers:**
   - Don't request credentials in email
   - No unexpected attachments
   - Authentic sender domain (avoid spoofing)
   - Relevant content for recipient

---

## Best Practices for XanoScript Implementation

### 1. **Construct Payload as Variables**
Break down the request body into variables to avoid XanoScript parsing issues with concatenation operators.

```xano
var $payload {
  value = {
    from: { address: $env.ZEPTO_FROM_EMAIL, name: $env.ZEPTO_FROM_NAME },
    to: [{ email_address: { address: $to_email, name: $recipient_name } }],
    subject: "Your Email Subject",
    htmlbody: $htmlbody,
    textbody: $textbody
  }
}
```

### 2. **Pre-build HTML and Text Bodies**
Don't build email bodies inline in the payload. Create them as variables first.

```xano
var $htmlbody {
  value = "<p>Hi " ~ $recipient_name ~ ",</p>" ~ "<p>Your content here</p>"
}

var $textbody {
  value = "Hi " ~ $recipient_name ~ "\n\nYour content here"
}
```

### 3. **Use Environment Variables for Credentials**
Store sensitive data in environment variables:
- `ZEPTO_API_KEY`: Send Mail Token
- `ZEPTO_FROM_EMAIL`: Verified sender email
- `ZEPTO_FROM_NAME`: Sender display name

```xano
security.create_http_client {
  hostname = "api.zeptomail.com"
  port = 443
  secure = true
  default_headers = {
    "Authorization": "zoho-enczapikey " ~ $env.ZEPTO_API_KEY,
    "Content-Type": "application/json"
  }
} as $http_client
```

### 4. **Trim and Validate Email Fields**
Always use `|trim` to remove whitespace and validate required fields.

```xano
precondition (($email|trim) != "") {
  error_type = "inputerror"
  error = "Email is required."
}

var $recipient_email {
  value = $email|trim
}
```

### 5. **Use Proper Function Syntax**
Use parentheses for function calls, not colon syntax:

```xano
// ✅ Correct
value = $field|first_notempty($fallback)

// ❌ Incorrect
value = $field|first_notempty:$fallback
```

### 6. **Add Unique Identifiers for Tracking**
Use `client_reference` to link email sends to database records.

```xano
var $payload {
  value = {
    ...
    client_reference: "order-" ~ $feud_order.id
  }
}
```

### 7. **Include Both HTML and Text Bodies**
Some email clients render HTML better, while others need plain text. Include both for compatibility.

### 8. **Validate Response Status**
Always check the HTTP response code and parse errors accordingly.

```xano
conditional {
  if ($response.status >= 200 && $response.status < 300) {
    // Success
  }
  else {
    // Handle error
    error_type = "servererror"
    error = $response.body.error.message
  }
}
```

### 8.5 **Complete XanoScript HTTP Client Implementation**

Here's a complete example of making a ZeptoMail API call in XanoScript:

```xano
// Build payload
var $payload {
  value = {
    from: {
      address: $env.ZEPTO_FROM_EMAIL,
      name: $env.ZEPTO_FROM_NAME
    },
    to: [
      {
        email_address: {
          address: $recipient_email,
          name: $recipient_name
        }
      }
    ],
    subject: $email_subject,
    htmlbody: $html_body,
    textbody: $text_body,
    track_opens: true,
    track_clicks: false,
    client_reference: "order-" ~ $order_id
  }
}

// Create HTTP client
security.create_http_client {
  hostname = "api.zeptomail.com"
  port = 443
  secure = true
  default_headers = {
    "Authorization": "zoho-enczapikey " ~ $env.ZEPTO_API_KEY,
    "Content-Type": "application/json"
  }
} as $http_client

// Make request
$http_client.request {
  path = "/v1.1/email"
  method = "POST"
  body = $payload|json_encode
} as $response

// Handle response
conditional {
  if ($response.status >= 200 && $response.status < 300) {
    // Success - parse response
    var $email_sent_data {
      value = $response.body.data
    }
    // Log or store email tracking info
    db.create email_log {
      data = {
        order_id: $order_id,
        recipient_email: $recipient_email,
        email_token: $email_sent_data.additional_info.email_token,
        status: "sent",
        sent_at: "now"|to_timestamp
      }
    } as $email_log_entry
  }
  else_if ($response.status >= 500) {
    // Server error - retry with exponential backoff
    error_type = "servererror"
    error = "ZeptoMail API error: " ~ $response.body.error.message
  }
  else {
    // Client error - validation issue
    error_type = "inputerror"
    error = $response.body.error.details|first.message|first_notnull:$response.body.error.message
  }
}
```

### 9. **Handle Special Characters Properly**
In HTML body, use proper HTML entities for special characters:
- `&` → `&amp;`
- `<` → `&lt;`
- `>` → `&gt;`
- `"` → `&quot;`
- `'` → `&#39;`

### 10. **Test with Debug Endpoints**
Create test endpoints that validate payload structure before sending.

---

## Common Email Templates

### 1. Order Confirmation Template

```json
{
  "from": {
    "address": "noreply@feud.com",
    "name": "FEUD Team"
  },
  "to": [{"email_address": {"address": "buyer@example.com", "name": "Buyer Name"}}],
  "subject": "Order #12345 Confirmed - FEUD",
  "htmlbody": "<h2>Order Confirmed!</h2><p>Hi Buyer Name,</p><p>Your order has been confirmed.</p><table><tr><td><strong>Order ID:</strong></td><td>12345</td></tr><tr><td><strong>Total:</strong></td><td>$99.99</td></tr></table><p>You will receive a shipping notification once your item ships.</p><p>Best,<br>The FEUD Team</p>",
  "textbody": "Order Confirmed!\n\nHi Buyer Name,\n\nYour order has been confirmed.\n\nOrder ID: 12345\nTotal: $99.99\n\nYou will receive a shipping notification once your item ships.\n\nBest,\nThe FEUD Team",
  "track_opens": true,
  "track_clicks": false
}
```

### 2. Shipping Notification Template

```json
{
  "from": {
    "address": "noreply@feud.com",
    "name": "FEUD Team"
  },
  "to": [{"email_address": {"address": "winner@example.com", "name": "Winner Name"}}],
  "subject": "📦 Your FEUD prize has been shipped!",
  "htmlbody": "<h2>Your Prize is on the Way!</h2><p>Hi Winner Name,</p><p>Great news! Your prize for <strong>Gaming Championship</strong> has been shipped.</p><p><strong>Shipping Details:</strong><br>Carrier: FedEx<br>Tracking Number: <a href='https://tracking.fedex.com/en-us/home?tracknumbers=1234567890'>1234567890</a></p><p>Please log in to FEUD to confirm receipt once it arrives.</p><p>Best,<br>The FEUD Team</p>",
  "textbody": "Your Prize is on the Way!\n\nHi Winner Name,\n\nGreat news! Your prize for Gaming Championship has been shipped.\n\nShipping Details:\nCarrier: FedEx\nTracking Number: 1234567890\nhttps://tracking.fedex.com/en-us/home?tracknumbers=1234567890\n\nPlease log in to FEUD to confirm receipt once it arrives.\n\nBest,\nThe FEUD Team",
  "track_opens": true,
  "track_clicks": true
}
```

### 3. Password Reset Template

```json
{
  "from": {
    "address": "noreply@feud.com",
    "name": "FEUD Team"
  },
  "to": [{"email_address": {"address": "user@example.com", "name": "User Name"}}],
  "subject": "Reset Your FEUD Password",
  "htmlbody": "<h2>Password Reset Request</h2><p>Hi User Name,</p><p>We received a request to reset your password. Click the link below to create a new password:</p><p><a href='https://feud.com/reset-password?token=abc123xyz' style='background-color: #FF6B35; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;'>Reset Password</a></p><p>This link expires in 24 hours.</p><p>If you didn't request this, please ignore this email.</p><p>Best,<br>The FEUD Team</p>",
  "textbody": "Password Reset Request\n\nHi User Name,\n\nWe received a request to reset your password. Click the link below to create a new password:\n\nhttps://feud.com/reset-password?token=abc123xyz\n\nThis link expires in 24 hours.\n\nIf you didn't request this, please ignore this email.\n\nBest,\nThe FEUD Team",
  "track_opens": false,
  "track_clicks": false
}
```

### 4. Welcome Email Template

```json
{
  "from": {
    "address": "noreply@feud.com",
    "name": "FEUD Team"
  },
  "to": [{"email_address": {"address": "newuser@example.com", "name": "New User"}}],
  "subject": "Welcome to FEUD! 🎮",
  "htmlbody": "<h2>Welcome to FEUD!</h2><p>Hi New User,</p><p>Thanks for joining FEUD - where gaming meets competition!</p><p>Here's what you can do:</p><ul><li>Explore featured feuds</li><li>Create your own feud</li><li>Compete with other players</li><li>Win amazing prizes</li></ul><p><a href='https://feud.com/explore' style='background-color: #FF6B35; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;'>Start Playing</a></p><p>Best,<br>The FEUD Team</p>",
  "textbody": "Welcome to FEUD!\n\nHi New User,\n\nThanks for joining FEUD - where gaming meets competition!\n\nHere's what you can do:\n- Explore featured feuds\n- Create your own feud\n- Compete with other players\n- Win amazing prizes\n\nStart playing: https://feud.com/explore\n\nBest,\nThe FEUD Team",
  "track_opens": true,
  "track_clicks": true
}
```

---

## Security & Best Practices

### Data Security

1. **PII Handling:**
   - Never log full email addresses in plain text
   - Use `client_reference` instead of email for public logs
   - Mask sensitive data in error messages
   - Example: "user@ex...com" instead of "user@example.com"

2. **API Key Protection:**
   - Store `ZEPTO_API_KEY` in environment variables ONLY
   - Never commit API keys to version control
   - Rotate keys regularly
   - Use separate API keys for development and production

3. **URL in Emails:**
   - Always use HTTPS URLs
   - Include token expiration times
   - Use signed URLs for sensitive operations
   - Example: `https://feud.com/confirm?token={signed_token}&expires={timestamp}`

### Deliverability Best Practices

1. **SPF/DKIM/DMARC:**
   - Configure SPF records for your domain
   - Enable DKIM in ZeptoMail
   - Set up DMARC policy
   - These prevent email spoofing and improve inbox placement

2. **Sender Reputation:**
   - Warm up new sending IPs gradually
   - Monitor bounce rates (should be < 5%)
   - Monitor complaint rate (should be < 0.1%)
   - Unsubscribe rates should align with industry standards

3. **List Hygiene:**
   - Remove hard bounces immediately
   - Flag soft bounces after 3 attempts
   - Remove complainers from future sends
   - Monitor engagement metrics in ZeptoMail dashboard

### Privacy Compliance

1. **Tracking Considerations:**
   - Get consent before enabling `track_opens` and `track_clicks`
   - Be transparent about tracking in your privacy policy
   - Consider GDPR, CCPA, and other privacy laws

2. **Unsubscribe Requirements:**
   - Always include unsubscribe link (required by law)
   - Honor unsubscribe requests immediately
   - For transactional emails, unsubscribe can be optional (order confirmations, resets, etc.)

3. **Email Content:**
   - Don't include malicious links or phishing attempts
   - Validate all user-generated content before sending
   - Use whitelisting for dynamic content

### Error Handling

1. **Don't Expose Internal Details:**
   - ❌ Bad: "Database connection error on server 192.168.1.1"
   - ✅ Good: "We're experiencing technical difficulties. Please try again later."

2. **Retry Logic:**
   - Retry on 5xx errors with exponential backoff: 1s, 2s, 4s, 8s, stop
   - Don't retry on 4xx errors (validation issues)
   - Set max retry attempts (e.g., 3 attempts)

3. **Logging:**
   - Log email send attempts (success/failure)
   - Store `request_id` for support reference
   - Use `client_reference` to link back to business records
   - Never log email content or body

---

## Testing Email Sending

### Using curl (for testing outside XanoScript):

```bash
curl -X POST https://api.zeptomail.com/v1.1/email \
  -H "Authorization: zoho-enczapikey YOUR_SEND_MAIL_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "from": {
      "address": "noreply@feud.com",
      "name": "FEUD Team"
    },
    "to": [
      {
        "email_address": {
          "address": "test@example.com",
          "name": "Test User"
        }
      }
    ],
    "subject": "Test Email",
    "htmlbody": "<p>This is a test email.</p>",
    "textbody": "This is a test email."
  }'
```

---

## Troubleshooting

### Issue: "UNVERIFIED_DOMAIN" Error
**Solution:** Verify the sender domain in your ZeptoMail Agent settings. Only verified domains can send emails.

### Issue: "INVALID_EMAIL_ADDRESS" Error
**Solution:** Validate email format before sending. Use regex or email validation functions.

### Issue: Missing Response Data
**Solution:** Check that all required fields are present: `from`, `to`, `subject`, and at least one body (`htmlbody` or `textbody`).

### Issue: Email Not Received
**Solution:** 
1. Check spam/junk folder
2. Verify sender domain reputation
3. Check ZeptoMail dashboard delivery reports
4. Review email body for spam triggers (excessive links, suspicious content)

---

## Additional Resources

- [ZeptoMail Dashboard](https://www.zoho.com/zeptomail/)
- [API Error Codes](https://www.zoho.com/zeptomail/help/api/error-codes.html)
- [Email Tracking Guide](https://www.zoho.com/zeptomail/help/email-tracking.html)
- [Batch Email Sending API](https://www.zoho.com/zeptomail/help/api/batch-email-sending.html)
- [Email Templates API](https://www.zoho.com/zeptomail/help/api/email-templates.html)
- [File Cache Documentation](https://www.zoho.com/zeptomail/help/file-cache.html)

---

**Last Updated:** March 8, 2026  
**API Version:** v1.1
