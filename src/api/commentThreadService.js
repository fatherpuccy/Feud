import apiClient from "./apiClient";
import { handleApiError } from "./errors";
import { SERVICE_BASE_URL } from "./feudgamingplatformService";

// Threaded Feud comment section: comments, replies, likes, pictures and GIF search.
// Player calls carry the per-Feud session token in the body so it stays out of
// URLs and logs; host calls rely on the account token apiClient attaches.

function fillPath(template, params) {
  return template.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(params[key] ?? ""));
}

async function send(config) {
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, ...config });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

function playerFields({ playerId, playerToken }) {
  return { player_id: playerId, player_token: playerToken };
}

// Plain JSON unless a picture is attached, which has to travel as multipart.
function buildBody(fields, mediaFile) {
  if (!mediaFile) return fields;
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") form.append(key, String(value));
  });
  form.append("media_image", mediaFile);
  return form;
}

/**
 * Every comment (newest 500), like and legacy Ask the Host follow-up on a Feud,
 * as flat lists: `{ items, likes, legacy_followups }`. Public.
 */
export function commentThreadGet(feudRef) {
  return send({ url: fillPath("/feud/{feud_ref}/thread", { feud_ref: feudRef }), method: "GET" });
}

/** Post a comment or a reply. Resolves to the new comment in its public shape. */
export function commentThreadPost({
  feudId,
  playerId,
  playerToken,
  asHost = false,
  toAdmin = false,
  message,
  parentCommentId,
  mediaFile,
  gifUrl,
  mediaWidth,
  mediaHeight,
} = {}) {
  const fields = {
    message: message || "",
    parent_comment_id: parentCommentId ?? null,
    gif_url: gifUrl || null,
    media_width: mediaWidth ?? null,
    media_height: mediaHeight ?? null,
    // to_admin sends a player's reply to the admin panel; host comments never go there.
    ...(asHost ? {} : { ...playerFields({ playerId, playerToken }), to_admin: toAdmin || null }),
  };
  const template = asHost ? "/feud/{feud_id}/thread/post/host" : "/feud/{feud_id}/thread/post";
  return send({ url: fillPath(template, { feud_id: feudId }), method: "POST", data: buildBody(fields, mediaFile) });
}

/** Like or unlike. Resolves to `{ comment_id, liked, like_count }`. */
export function commentThreadLike({ feudId, commentId, playerId, playerToken, asHost = false } = {}) {
  const template = asHost ? "/feud/{feud_id}/thread/{comment_id}/like/host" : "/feud/{feud_id}/thread/{comment_id}/like";
  return send({
    url: fillPath(template, { feud_id: feudId, comment_id: commentId }),
    method: "POST",
    data: asHost ? {} : playerFields({ playerId, playerToken }),
  });
}

/** Soft-delete a comment: players their own, the host any on their Feud. */
export function commentThreadDelete({ feudId, commentId, playerId, playerToken, asHost = false } = {}) {
  const template = asHost ? "/feud/{feud_id}/thread/{comment_id}/delete/host" : "/feud/{feud_id}/thread/{comment_id}/delete";
  return send({
    url: fillPath(template, { feud_id: feudId, comment_id: commentId }),
    method: "POST",
    data: asHost ? {} : playerFields({ playerId, playerToken }),
  });
}

/**
 * Giphy search through Xano (trending when `q` is empty). Registered players
 * search with their session; the Feud's host with their account token.
 */
export function gifSearch({ feudId, playerId, playerToken, asHost = false, q = "", offset = 0 } = {}) {
  return send({
    url: asHost ? "/gifs/search/host" : "/gifs/search",
    method: "POST",
    data: asHost ? { feud_id: feudId, q, offset } : { feud_id: feudId, ...playerFields({ playerId, playerToken }), q, offset },
  });
}
