import { Link } from "react-router-dom";
import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";
import { getPostsSortedByDate, formatPostDate } from "../lib/blogPosts";

export default function Blog() {
  const posts = getPostsSortedByDate();

  return (
    <ContentPageLayout
      title="Feud Strategy & News"
      documentTitle="Blog"
      subtitle="Original guides, strategy breakdowns, and how-tos for players and hosts — from winning your first feud to running one of your own."
    >
      <ContentSection heading="Latest articles">
        <div className="grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <Link
              key={post.slug}
              to={post.path}
              className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 transition-colors hover:border-orange-300 hover:bg-orange-50/40"
            >
              <span className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
                <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-orange-600">{post.tag}</span>
                <span>{formatPostDate(post.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{post.readingTime}</span>
              </span>
              <span className="mt-3 text-lg font-semibold leading-snug text-neutral-900 group-hover:text-orange-600">
                {post.title}
              </span>
              <span className="mt-2 text-sm leading-relaxed text-neutral-600">{post.excerpt}</span>
              <span className="mt-4 text-sm font-semibold text-orange-500 group-hover:underline">
                Read article →
              </span>
            </Link>
          ))}
        </div>
      </ContentSection>

      <ContentSection heading="Where to go next">
        <p>
          Ready to put any of this into practice? Head to the{" "}
          <Link className="text-orange-500 hover:underline" to="/marketplace">
            giveaway hub
          </Link>{" "}
          to find an active feud, brush up with the{" "}
          <Link className="text-orange-500 hover:underline" to="/guides">
            game guides
          </Link>
          , or read{" "}
          <Link className="text-orange-500 hover:underline" to="/how-it-works">
            How Feud Works
          </Link>{" "}
          for the full rundown.
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
