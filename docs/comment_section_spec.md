# Feud comment section (Reddit-style) — backend

The "Ask the host" section on the public Feud page is now a threaded comment section:
players comment, reply to each other at any depth, tag each other, attach images or
GIFs, and like comments. Everyone sees who liked a comment as a row of overlapping
avatars.

**Status:** live in the Xano workspace (Feud Backend, workspace 1). Source files are in
`my-workspace/` (paths at the end). Frontend: `src/components/FeudComments.jsx` and
`src/api/commentThreadService.js`.

## Decisions

| Topic | Decision |
|---|---|
| Media | Image uploads (stored in Xano) **and** GIF search through Giphy |
| Replies | Nested like Reddit. Stored up to depth 10; the page indents 5 levels, then shows "Continue this thread" |
| Tags | `@username` is highlighted on the page only. **No notifications** |
| Who can take part | Players registered on the Feud (with a live session) and the Feud host. Everyone else can read |
| `@feud` | Unchanged: any player comment or reply containing `@feud` is flagged for the admin moderators |

Why Giphy: Google shut down the Tenor API on 2026-06-30. Giphy's beta key is capped at
roughly 100 searches per hour, so a **production key** is needed before launch, and the
picker shows "Powered by GIPHY".

## Still working as before

- Admin moderator notifications: `admin/comments/notifications` (reads `feud_comment.flagged_for_admin`).
  Each item now also carries `parent_comment_id` and `parent` (the comment it replies to: author,
  message, and the Feud answer on it), so the admin panel shows replies in context with a
  "View on Feud" link.
- Admin official reply: `admin/comments/{comment_id}/reply`. The answer shows under that comment.
- Host notifications: `host/comment_notifications` (now skips the host's own comments and deleted ones).
- Notification deep links: `/feud/{slug}?commentId={id}#ask-host`.
- Existing comments. Old `host_reply_message`, `admin_reply_message` and `feud_comment_followup`
  rows still show, read-only, under the question they belong to.

---

## Tables

### `feud_comment` (extended)

New optional fields:

| Field | Type | Notes |
|---|---|---|
| `parent_comment_id` | int? → `feud_comment` | Unset for a top-level comment |
| `root_comment_id` | int? → `feud_comment` | Top-level comment of the thread |
| `depth` | int? = 0 | Parent's depth + 1, max 10 |
| `author_type` | enum? `player`, `host`, `admin` = `player` | |
| `author_user_id` | int? → `user` | Set when the host wrote the comment |
| `media_type` | enum? `image`, `gif` | |
| `media_image` | image? | Uploaded picture |
| `media_url` | text? | Giphy URL |
| `media_width`, `media_height` | int? | Sent by the browser for layout |
| `like_count` | int? = 0 | Recounted after every like change |
| `reply_count` | int? = 0 | Direct, non-deleted replies; recounted after every reply or delete |
| `is_deleted` | bool? = false | Soft delete |
| `deleted_at` | timestamp? | |
| `deleted_by` | enum? `author`, `host`, `admin` | |

Changed: `feud_player_id` and `message` are now optional (host comments have no player;
a comment can be only a picture). `player_username_snapshot` stays required and holds the
author's display name for host comments too.

New indexes: `parent_comment_id`, `root_comment_id`, (`feud_id`, `parent_comment_id`).

### `feud_comment_like` (new)

`feud_comment_id`, `feud_id`, `liker_type` (`player` / `host` / `admin`), `feud_player_id?`,
`user_id?`, `liker_username_snapshot`, `liker_key`.

`liker_key` is `player:{id}` or `user:{id}`, with a **unique** index on
(`feud_comment_id`, `liker_key`), so a person can like a comment once.

## Functions

- `comments/resolve_player` — checks `feud_id` + `player_id` + `player_token` against
  `feud_player.session_token` (same rule as the boost endpoints) and rejects disqualified players.
- `comments/public_shape` — the public shape of one comment. A deleted comment keeps its
  place in the thread but has no message, media or author.

## Endpoints (API group: Feud Gaming Platform)

Player endpoints use `POST` and take `player_id` + `player_token` in the body, so the
session token stays out of URLs and logs. Host endpoints use `auth = "user"` and check
that the caller owns the Feud.

| Endpoint | Who | What |
|---|---|---|
| `GET feud/{feud_ref}/thread` | Public | Every comment (newest 500), like and legacy follow-up on the Feud, as flat lists |
| `POST feud/{feud_id}/thread/post` | Player | Post a comment or reply. Multipart when `media_image` is attached |
| `POST feud/{feud_id}/thread/post/host` | Host | Same, as the host |
| `POST feud/{feud_id}/thread/{comment_id}/like` | Player | Like or unlike |
| `POST feud/{feud_id}/thread/{comment_id}/like/host` | Host | Like or unlike, as the host |
| `POST feud/{feud_id}/thread/{comment_id}/delete` | Player | Soft-delete own comment |
| `POST feud/{feud_id}/thread/{comment_id}/delete/host` | Host | Soft-delete any comment on their Feud |
| `POST gifs/search` | Player | Giphy search (trending when `q` is empty) |

Post inputs: `message?` (max 2000), `parent_comment_id?`, `media_image?` **or** `gif_url?`,
`media_width?`, `media_height?`, plus `to_admin?` and the `website` honeypot on the player endpoint.

### Rules

- Player posts and likes need the Feud to be `active`. Players can delete their own
  comments at any time. The host can post, like and delete regardless of status.
- Rate limits (via `utils/rate_limit_check`): player posts 1 per 5 s and 30 per hour;
  host posts 1 per 3 s; likes 60 per minute; GIF searches 30 per minute.
- `gif_url` must start with a Giphy media host (`media.giphy.com`, `media0`–`media4`, `i.giphy.com`).
- A host reply to a player's comment sets that comment's `status` to `replied`, which
  clears it from the host's unanswered count.
- Any comment containing `@feud` (any case) is flagged for the admin panel, whether a player
  or the host wrote it. A player's comment is also flagged when it is sent with
  `to_admin: true`. The page sends `to_admin` when a player replies to an answer from the Feud team,
  so players can keep a conversation going with admins without typing `@feud`. The admin answers
  it from the panel as usual, and that answer shows under the player's reply.
- GIF search sends `api_key = $env.GIPHY_API_KEY`, `rating = pg-13`, `limit = 24` and
  returns `{ items: [{ id, title, url, preview_url, width, height }] }`.

### Thread response

```json
{
  "itemsTotal": 3,
  "items": [
    {
      "id": 54,
      "feud_id": 50,
      "parent_comment_id": 0,
      "root_comment_id": 0,
      "depth": 0,
      "created_at": 1789179227950,
      "is_deleted": false,
      "author": { "type": "player", "player_id": 240, "user_id": 0, "username": "Jack-sparrow" },
      "message": "@feud can you ship to Cyprus ?",
      "media": null,
      "flagged_for_admin": true,
      "like_count": 0,
      "reply_count": 0,
      "host_reply_message": "",
      "host_reply_at": 0,
      "host_username_snapshot": "",
      "admin_reply_message": "",
      "admin_reply_at": 0,
      "admin_username_snapshot": ""
    }
  ],
  "likes": [
    { "comment_id": 54, "type": "player", "player_id": 12, "user_id": 0, "username": "Tsuku", "created_at": 1789180000000 }
  ],
  "legacy_followups": []
}
```

- `media` is `{ type: "gif", url, width, height }` or `{ type: "image", image: <Xano image object>, width, height }`.
- Unset ids come back as `0`, not `null`: a top-level comment has `parent_comment_id: 0`.
- The page builds the reply tree, the Top/New order and "liked by you" from these lists.

---

## Changed from the original plan

- **No admin write endpoints.** Admins still answer through `admin/comments/{comment_id}/reply`.
- **No server-side `@username` matching** (`mentioned_player_ids` was dropped). Tags only
  highlight, so the page matches names against people in the thread.
- **Image size and type limits are enforced in the browser only** (5 MB; JPEG, PNG, WebP,
  GIF). Xano file inputs don't expose size or type to XanoScript.
- **One flat thread endpoint instead of paged nested replies.** Simpler XanoScript, and it
  avoids legacy rows with no `like_count` jumping to the top of a "Top" sort.

## XanoScript gotchas found while building this

- **A filter argument at the end of a line swallows the next key** in an object literal:
  `depth: $c.depth|first_notnull:0` followed by `created_at: ...` silently drops `created_at`.
  Wrap such values in parentheses: `depth: ($c.depth|first_notnull:0)`.
- **Keep a filter chain alone in its expression.** `($message|to_lower|contains:"@feud") || ...`
  never came out true, so no comment was flagged from 14 Sep to 15 Oct 2026. Compute each
  filter chain into its own variable, then combine them with a `conditional`.
- **Unset ints read as `0`**, so check `($x|first_notnull:0) > 0` rather than `$x != null`.
- **Partial pushes** (`xano workspace push -i ...`) print "Unresolved References" warnings
  for every table or function outside the pushed files. They're harmless when those objects
  already exist live.
- **Non-interactive pushes need `--force`** to skip the confirmation prompt. Run `--dry-run` first.

## Still to do

1. Request a **production** Giphy key before launch. `GIPHY_API_KEY` is set in Xano (and in
   `.env.local` for reference) with a beta key, which allows roughly 100 searches per hour.
   Swap in the production key under the same name when Giphy approves it.
2. Retire `POST feud/{feud_id}/player/{player_id}/comments`, or add the session token check.
   It doesn't verify the token, so anyone can post as any player id. The new page no longer calls it.
3. Optional cleanup: the unused `feu_comment` table and duplicate `GET feu/{feud_ref}/comments` endpoint.

## Source files (`my-workspace/`)

- `table/feud_comment.xs`, `table/feud_comment_like.xs`
- `function/comments/resolve_player.xs`, `function/comments/public_shape.xs`
- `api/feud_gaming_platform/feud/feud_ref/thread_GET.xs`
- `api/feud_gaming_platform/feud/feud_id/thread/` — `post_POST.xs`, `post/host_POST.xs`,
  `comment_id/like_POST.xs`, `comment_id/like/host_POST.xs`, `comment_id/delete_POST.xs`,
  `comment_id/delete/host_POST.xs`
- `api/feud_gaming_platform/gifs/search_POST.xs`
- `api/feud_gaming_platform/host/comment_notifications_GET.xs`
