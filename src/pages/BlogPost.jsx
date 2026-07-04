import { Link, Navigate, useParams } from "react-router-dom";
import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";
import { BLOG_AUTHOR, BLOG_SLUG_REDIRECTS, getPostBySlug, getPostsSortedByDate, formatPostDate } from "../lib/blogPosts";

function Block({ block }) {
  if (block.type === "ul") {
    return (
      <ul className="list-disc space-y-2 pl-5">
        {block.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    );
  }
  if (block.type === "ol") {
    return (
      <ol className="list-decimal space-y-2 pl-5">
        {block.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ol>
    );
  }
  return <p>{block.text}</p>;
}

export default function BlogPost() {
  const { slug } = useParams();
  const post = getPostBySlug(slug);

  // Renamed slug: permanent redirect to the article's current URL.
  if (!post && BLOG_SLUG_REDIRECTS[slug]) {
    return <Navigate to={BLOG_SLUG_REDIRECTS[slug]} replace />;
  }

  // Unknown slug: send readers back to the blog index rather than a dead page.
  if (!post) {
    return <Navigate to="/blog" replace />;
  }

  const others = getPostsSortedByDate()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  return (
    <ContentPageLayout
      title={post.title}
      documentTitle={post.title}
      description={post.excerpt}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-orange-600">
            {post.tag}
          </span>
          <span>{formatPostDate(post.date)}</span>
          <span aria-hidden="true">·</span>
          <span>{post.readingTime}</span>
          <span aria-hidden="true">·</span>
          <span>
            By{" "}
            <Link className="font-medium text-neutral-700 underline decoration-neutral-300 underline-offset-2 hover:text-orange-600" to={BLOG_AUTHOR.href}>
              {BLOG_AUTHOR.name}
            </Link>
            , {BLOG_AUTHOR.role}
          </span>
        </span>
      }
    >
      {post.lead && (
        <p className="text-base font-medium leading-relaxed text-neutral-800">{post.lead}</p>
      )}

      {post.sections.map((section) => (
        <ContentSection key={section.heading} heading={section.heading}>
          {section.blocks.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </ContentSection>
      ))}

      <ContentSection heading="Keep reading">
        <ul className="list-disc space-y-2 pl-5">
          {others.map((p) => (
            <li key={p.slug}>
              <Link className="font-medium text-orange-500 hover:underline" to={p.path}>
                {p.title}
              </Link>
            </li>
          ))}
          <li>
            <Link className="font-medium text-orange-500 hover:underline" to="/blog">
              See all articles
            </Link>
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="Ready to play?">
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
    </ContentPageLayout>
  );
}
