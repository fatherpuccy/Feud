import { Link } from "react-router-dom";
import ContentPageLayout, { ContentSection } from "../../components/ContentPageLayout";
import { GAME_GUIDES } from "../../lib/gameGuides";

// Shared chrome for an individual game guide: the standard content layout plus a
// consistent set of calls-to-action and links to the other guides. This keeps
// the four guide pages visually consistent and well cross-linked, which helps
// both readers and search/indexing crawlers move between related content.
export default function GuideLayout({ slug, title, subtitle, children }) {
  const others = GAME_GUIDES.filter((guide) => guide.slug !== slug);

  return (
    <ContentPageLayout title={title} subtitle={subtitle}>
      {children}

      <ContentSection heading="Put it into practice">
        <p>
          The fastest way to improve is to run the game a few times with these tips in mind. Open an
          active feud, take some practice attempts, and remember that only your best valid time is
          kept — so there is no penalty for experimenting.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            to="/marketplace"
            className="inline-flex items-center rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
          >
            Browse the giveaway hub
          </Link>
          <Link
            to="/how-it-works"
            className="inline-flex items-center rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-50"
          >
            How Feud works
          </Link>
        </div>
      </ContentSection>

      <ContentSection heading="More game guides">
        <ul className="list-disc space-y-2 pl-5">
          {others.map((guide) => (
            <li key={guide.slug}>
              <Link className="font-medium text-orange-500 hover:underline" to={guide.path}>
                {guide.game} guide
              </Link>{" "}
              — {guide.tagline}
            </li>
          ))}
          <li>
            <Link className="font-medium text-orange-500 hover:underline" to="/guides">
              See all Feud game guides
            </Link>
          </li>
        </ul>
      </ContentSection>
    </ContentPageLayout>
  );
}
