import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, ArrowUpRight } from "lucide-react";
import { store } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "News & Insights | Select Group",
  description: "Latest news, project updates and insights from Select Group (Pty) Ltd.",
};

export default function NewsPage() {
  const posts = store
    .all("blogPosts")
    .filter((p) => p.published)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <div className="min-h-screen bg-[var(--warm-cream)]">
      <div className="relative h-[40vh] min-h-[320px] bg-[var(--earth-dark)]">
        <div className="relative z-10 h-full flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">News &amp; Insights</h1>
            <p className="text-xl text-white/80 max-w-2xl">Latest news and updates from Select Group</p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[var(--warm-cream)] to-transparent" />
      </div>

      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {posts.length === 0 ? (
            <p className="text-center text-[var(--stone-gray)] py-16">No posts yet. Check back soon.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {posts.map((p) => (
                <article key={p.id} className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
                  {p.coverImage && (
                    <div className="aspect-[16/9] bg-[var(--sand-light)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.coverImage} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-3 py-1 bg-[var(--clay-brown)]/10 rounded-full text-xs font-medium text-[var(--clay-brown)]">{p.category}</span>
                      <span className="flex items-center gap-1 text-xs text-[var(--stone-gray)]"><Calendar className="w-3 h-3" /> {formatDate(p.createdAt)}</span>
                    </div>
                    <h2 className="text-lg font-bold text-[var(--earth-dark)] mb-2">{p.title}</h2>
                    <p className="text-sm text-[var(--stone-gray)] leading-relaxed line-clamp-3">{p.excerpt || p.body}</p>
                    {p.author && <p className="text-xs text-[var(--stone-gray)] mt-3">By {p.author}</p>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}