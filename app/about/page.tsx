import type { Metadata } from "next";
import { Target, Lightbulb, Shield, Users } from "lucide-react";
import { store, connectDB } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "About Us | Select Group",
  description: "Select Group (Pty) Ltd — consulting civil and structural engineering, established 2017, ECSA & NHBRC registered.",
};

const values = [
  { icon: Target, title: "Excellence", description: "We strive for excellence in every aspect of our work." },
  { icon: Lightbulb, title: "Innovation", description: "Embracing modern techniques and technologies." },
  { icon: Shield, title: "Integrity", description: "Operating with honesty, transparency and ethics." },
  { icon: Users, title: "Collaboration", description: "Working closely with clients for mutual success." },
];

export default async function AboutPage() {
  await connectDB();
  const team = store
    .all("webTeam")
    .filter((m) => m.active)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <div className="min-h-screen bg-[var(--warm-cream)]">
      <div className="relative h-[60vh] min-h-[480px] overflow-hidden bg-[var(--earth-dark)]">
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url('/images/hero_before.png')" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--earth-dark)]/90 to-[var(--earth-dark)]/60" />
        <div className="relative z-10 h-full flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6">About Us</h1>
            <p className="text-xl text-white/80 max-w-2xl">Consulting Civil and Structural Engineering since 2017</p>
          </div>
        </div>
      </div>

      <div className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center mb-24">
            <div>
              <span className="inline-block text-[var(--clay-brown)] font-semibold text-sm tracking-wider uppercase mb-4">Our Story</span>
              <h2 className="text-4xl lg:text-5xl font-bold text-[var(--earth-dark)] mb-6">Building a Legacy of Excellence</h2>
              <p className="text-lg text-[var(--stone-gray)] mb-6 leading-relaxed">
                Select Group (Pty) Ltd was established in 2017 as a consulting civil and structural engineering firm. Since 2020 it has grown into a full-time consultancy serving private developers and government departments.
              </p>
              <p className="text-[var(--stone-gray)] leading-relaxed">
                Based in Nelspruit, Mpumalanga, we serve clients across Mpumalanga, KwaZulu-Natal, Gauteng, and Limpopo. No project is too small, and we pride ourselves on professional service with options to choose from.
              </p>
            </div>
            <div className="relative">
              <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl bg-[var(--sand-light)] relative">
                <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero_after.png')" }} />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-[var(--clay-brown)] text-white p-6 rounded-2xl shadow-xl">
                <div className="text-4xl font-bold">2017</div>
                <div className="text-sm text-white/80">Established</div>
              </div>
            </div>
          </div>

          <div className="mb-24">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="inline-block text-[var(--clay-brown)] font-semibold text-sm tracking-wider uppercase mb-4">Our Values</span>
              <h2 className="text-4xl lg:text-5xl font-bold text-[var(--earth-dark)]">What We Stand For</h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {values.map((v, i) => (
                <div key={i} className="p-6 bg-white rounded-2xl shadow-lg text-center">
                  <div className="w-14 h-14 bg-[var(--clay-brown)]/10 rounded-xl flex items-center justify-center mx-auto mb-4"><v.icon className="w-7 h-7 text-[var(--clay-brown)]" /></div>
                  <h3 className="text-lg font-bold text-[var(--earth-dark)] mb-2">{v.title}</h3>
                  <p className="text-[var(--stone-gray)] text-sm">{v.description}</p>
                </div>
              ))}
            </div>
          </div>

          {team.length > 0 && (
            <div className="mb-24">
              <div className="text-center max-w-3xl mx-auto mb-16">
                <span className="inline-block text-[var(--clay-brown)] font-semibold text-sm tracking-wider uppercase mb-4">Our Team</span>
                <h2 className="text-4xl lg:text-5xl font-bold text-[var(--earth-dark)]">Meet the People</h2>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {team.map((m) => (
                  <div key={m.id} className="bg-white rounded-2xl overflow-hidden shadow-lg text-center">
                    <div className="aspect-square bg-[var(--sand-light)] flex items-center justify-center">
                      {m.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photo} alt={m.name} className="w-full h-full object-cover" />
                      ) : (
                        <Users className="w-12 h-12 text-[var(--clay-brown)]/40" />
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-bold text-[var(--earth-dark)]">{m.name}</h3>
                      <p className="text-sm text-[var(--clay-brown)]">{m.title}</p>
                      {m.bio && <p className="text-xs text-[var(--stone-gray)] mt-2 line-clamp-3">{m.bio}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl p-8 lg:p-12 shadow-lg">
            <h3 className="text-2xl font-bold text-[var(--earth-dark)] mb-6">Professional Registrations</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex items-start gap-4 p-4 bg-[var(--warm-cream)] rounded-xl">
                <Shield className="w-8 h-8 text-[var(--clay-brown)] flex-shrink-0" />
                <div><h4 className="font-bold text-[var(--earth-dark)]">ECSA Registered</h4><p className="text-sm text-[var(--stone-gray)]">Engineering Council of South Africa</p></div>
              </div>
              <div className="flex items-start gap-4 p-4 bg-[var(--warm-cream)] rounded-xl">
                <Shield className="w-8 h-8 text-[var(--clay-brown)] flex-shrink-0" />
                <div><h4 className="font-bold text-[var(--earth-dark)]">NHBRC Certified</h4><p className="text-sm text-[var(--stone-gray)]">National Home Builders Registration Council</p></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}