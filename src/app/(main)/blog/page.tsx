import { BlogCard } from "@/components/blog/blog-card";
import { getPublishedPostCount, getPublishedPosts } from "@/lib/content";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog",
  description: "Articles on software development, technology, and engineering by Festo Wampamba.",
};

export default async function BlogPage(props: { searchParams?: Promise<{ page?: string }> }) {
  const searchParams = await props.searchParams;
  const currentPage = Number(searchParams?.page) || 1;
  const postsPerPage = 6;

  const totalPosts = await getPublishedPostCount();

  const totalPages = Math.ceil(totalPosts / postsPerPage) || 1;
  const page = Math.max(1, Math.min(currentPage, totalPages));
  const offset = (page - 1) * postsPerPage;

  const posts = await getPublishedPosts(postsPerPage, offset);

  return (
    <div>
      <header className="mb-12 border-b border-border pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Journal</p>
        <h1 className="font-editorial mt-2 text-4xl text-foreground sm:text-6xl">Blog</h1>
        <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
          Notes on software development, technology, and engineering.
        </p>
      </header>

      {posts.length === 0 ? (
        <div className="text-center py-12 border border-jet bg-eerie-black-1 rounded-2xl">
          <p className="text-light-gray">No blog posts found at the moment. Check back soon!</p>
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(max(min(100%,22rem),calc((100%_-_60px)/3)),1fr))] gap-[30px] mb-10">
          {posts.map((post, index) => {
            const dateStr = new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            });
            return (
              <BlogCard
                key={post.id}
                priority={index === 0}
                title={post.title}
                category={post.category || "Uncategorized"}
                date={dateStr}
                image={post.coverImage || "/images/blog-placeholder.jpg"}
                description={post.excerpt || ""}
                link={`/blog/${post.slug}`}
                isFeatured={post.isFeatured}
              />
            );
          })}
        </ul>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="flex justify-center mt-8">
          <ul className="flex items-center gap-2">
            <li>
              {page > 1 ? (
                <Link
                  href={`/blog?page=${page - 1}`}
                  className="flex items-center gap-1 text-orange-yellow-crayola bg-transparent border border-jet px-4 py-2 rounded-lg hover:bg-jet transition-colors text-sm font-medium"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </Link>
              ) : (
                <span className="flex items-center gap-1 text-light-gray-70 border border-jet px-4 py-2 rounded-lg opacity-50 cursor-not-allowed text-sm font-medium">
                  <ChevronLeft className="w-4 h-4" /> Prev
                </span>
              )}
            </li>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <li key={num} className="hidden sm:block">
                <Link
                  href={`/blog?page=${num}`}
                  className={`flex items-center justify-center w-9 h-9 border border-jet rounded-lg transition-colors text-sm font-medium ${
                    page === num
                      ? "text-orange-yellow-crayola bg-border-gradient-onyx border-orange-yellow-crayola/30 shadow-1"
                      : "text-light-gray hover:bg-jet"
                  }`}
                >
                  {num}
                </Link>
              </li>
            ))}

            <li>
              {page < totalPages ? (
                <Link
                  href={`/blog?page=${page + 1}`}
                  className="flex items-center gap-1 text-orange-yellow-crayola bg-transparent border border-jet px-4 py-2 rounded-lg hover:bg-jet transition-colors text-sm font-medium"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </Link>
              ) : (
                <span className="flex items-center gap-1 text-light-gray-70 border border-jet px-4 py-2 rounded-lg opacity-50 cursor-not-allowed text-sm font-medium">
                  Next <ChevronRight className="w-4 h-4" />
                </span>
              )}
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
