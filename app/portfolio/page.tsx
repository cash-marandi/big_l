import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { store, connectDB } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Portfolio | Select Group",
  description: "Explore completed engineering projects by Select Group (Pty) Ltd.",
};

export default async function PortfolioPage() {
  await connectDB();
  const items = store.all("portfolioItems").sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <div className="min-h-screen bg-[var(--warm-cream)]">
      <div className="relative h-[50vh] min-h-[360px] bg-[var(--earth-dark)]">
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url('/images/hero_after.png')" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--earth-dark)]/90 to-[var(--earth-dark)]/60" />
        <div className="relative z-10 h-full flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">Our Portfolio</h1>
            <p className="text-xl text-white/80 max-w-2xl">Explore our completed projects</p>
          </div>
        </div>
      </div>

      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {items.length === 0 ? (
            <p className="text-center text-[var(--stone-gray)] py-16">No projects yet. Check back soon.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {items.map((i) => (
                <article key={i.id} className="group block bg-white rounded-3xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
                  <div className="relative aspect-[4/3] bg-[var(--sand-light)]">
                    {i.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--stone-gray)]">No image</div>
                    )}
                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-medium text-[var(--earth-dark)]">{i.category}</span>
                      {i.featured && <span className="px-3 py-1 bg-[var(--clay-brown)] rounded-full text-xs font-medium text-white">Featured</span>}
                    </div>
                    {i.year && <span className="absolute top-4 right-4 px-3 py-1 bg-[var(--clay-brown)] rounded-full text-xs font-medium text-white">{i.year}</span>}
                  </div>
                  <div className="p-6">
                    {i.location && <p className="flex items-center gap-1.5 text-sm text-[var(--stone-gray)] mb-2"><MapPin className="w-4 h-4" /> {i.location}</p>}
                    <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">{i.title}</h2>
                    <p className="text-sm text-[var(--stone-gray)] leading-relaxed line-clamp-2">{i.description}</p>
                    {i.client && <p className="text-xs text-[var(--stone-gray)] mt-3">Client: <span className="font-medium text-[var(--earth-dark)]">{i.client}</span></p>}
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