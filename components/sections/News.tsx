"use client";

import { useState } from "react";
import { Calendar, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
}

const defaultNews: NewsItem[] = [
  { id: "1", title: "Select Group Expands Services to KwaZulu-Natal", excerpt: "We are proud to announce the expansion of our consulting engineering services to KwaZulu-Natal.", category: "Company News", date: "2024-03-15" },
  { id: "2", title: "ECSA Registration Renewal", excerpt: "Select Group has successfully renewed its ECSA registration.", category: "Company News", date: "2024-03-10" },
  { id: "3", title: "New Project Management Team Member", excerpt: "We are excited to welcome a new senior engineer to the team.", category: "Team", date: "2024-02-28" },
];

export default function News({ posts = defaultNews }: { posts?: NewsItem[] }) {
  const [selectedCategory] = useState("All");
  const filtered = selectedCategory === "All" ? posts : posts.filter((p) => p.category === selectedCategory);

  return (
    <section id="news" className="relative py-24 lg:py-32 bg-[var(--warm-cream)] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between mb-16">
          <div className="max-w-2xl mb-8 lg:mb-0">
            <span className="inline-block text-[var(--clay-brown)] font-semibold text-sm tracking-wider uppercase mb-4">Latest Updates</span>
            <h2 className="text-4xl lg:text-5xl font-bold text-[var(--earth-dark)] mb-6">News &amp; <span className="text-[var(--clay-brown)]">Insights</span></h2>
            <p className="text-lg text-[var(--stone-gray)] leading-relaxed">Stay updated with our latest projects and company announcements.</p>
          </div>
          <Link href="/news" className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--clay-brown)] text-white rounded-full font-semibold hover:bg-[var(--clay-brown-dark)] transition-all duration-300 self-start">View All News <ArrowUpRight className="w-5 h-5" /></Link>
        </div>

        {filtered.length === 0 ? (
          <p className="text-center text-[var(--stone-gray)] py-12">No posts yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((a) => (
              <Link key={a.id} href="/news" className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 block">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-3 py-1 bg-[var(--clay-brown)]/10 rounded-full text-xs font-medium text-[var(--clay-brown)]">{a.category}</span>
                    <span className="flex items-center gap-1 text-xs text-[var(--stone-gray)]"><Calendar className="w-3 h-3" /> {a.date}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[var(--earth-dark)] mb-3 group-hover:text-[var(--clay-brown)] transition-colors duration-300 line-clamp-2">{a.title}</h3>
                  <p className="text-[var(--stone-gray)] text-sm leading-relaxed line-clamp-3">{a.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}