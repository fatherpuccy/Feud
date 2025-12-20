import { Link } from "react-router-dom";
import resolveImageUrl from "../lib/resolveImageUrl";

function normalizeGame(raw) {
  const g = raw?.game ? raw.game : raw;
  const id = g?.id ?? g?.game_id ?? raw?.game_id ?? raw?.id;
  const title = g?.title || g?.name || raw?.title || raw?.name || (id ? `Game #${id}` : "Game");
  const description = g?.description || g?.summary || raw?.description || raw?.summary || "";
  const prize = g?.prize_per_winner || g?.winner_prize || g?.prize || raw?.winner_prize || raw?.prize_per_winner || raw?.prize || null;
  const winners = g?.num_winners || g?.winners || raw?.total_winners || 50;
  const start = g?.start_time || g?.start_at || g?.start || g?.start_window || raw?.start_time || raw?.start_at || raw?.start || raw?.start_window;
  const image = resolveImageUrl(
    g?.picture ??
      raw?.picture ??
      g?.thumbnail ??
      g?.image_url ??
      g?.banner ??
      g?.cover ??
      g?.image ??
      raw?.thumbnail ??
      raw?.image_url ??
      raw?.banner ??
      raw?.cover ??
      raw?.image
  );
  return { id, title, description, prize, winners, start, image };
}

export default function GameCard({ game }) {
  const n = normalizeGame(game);
  const startText = n.start ? new Date(n.start).toLocaleString() : null;

  return (
    <div className="rounded-lg border border-gray-200 overflow-hidden bg-white shadow-sm hover:shadow transition">
      <div className="relative h-40 bg-gradient-to-br from-primary-100 to-white">
        {n.image && (
          <img
            src={n.image}
            alt={n.title}
            className="absolute inset-0 h-full w-full object-cover no-invert"
            data-no-invert="true"
          />
        )}
        <div className="absolute inset-0 bg-black/5" />
      </div>
      <div className="p-4">
        <div className="font-semibold text-gray-900 line-clamp-1">{n.title}</div>
        <div className="text-sm text-gray-600 line-clamp-2 mt-1">{n.description}</div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-gray-700">
          <div className="rounded-md bg-gray-50 px-3 py-2">
            <div className="text-xs text-gray-500">Prize / winner</div>
            <div className="font-medium">{n.prize ?? "TBA"}</div>
          </div>
          <div className="rounded-md bg-gray-50 px-3 py-2">
            <div className="text-xs text-gray-500">Winners</div>
            <div className="font-medium">{n.winners}</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            {startText ? `Starts: ${startText}` : `ID: ${n.id ?? "—"}`}
          </div>
          {n.id && (
            <Link to={`/games?game_id=${encodeURIComponent(n.id)}`} className="text-primary-700 hover:text-primary-900 text-sm font-medium">
              View
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
