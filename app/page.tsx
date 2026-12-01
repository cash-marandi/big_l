import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Services from "@/components/sections/Services";
import Portfolio from "@/components/sections/Portfolio";
import WhyChooseUs from "@/components/sections/WhyChooseUs";
import ClientLogos from "@/components/sections/ClientLogos";
import News from "@/components/sections/News";
import ContactCTA from "@/components/sections/ContactCTA";
import CTABanner from "@/components/sections/CTABanner";
import { store, connectDB } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  await connectDB();

  const posts = store
    .all("blogPosts")
    .filter((p) => p.published)
    .map((p) => ({
      id: p.id,
      title: p.title,
      excerpt: p.excerpt || p.body,
      category: p.category,
      date: (p.createdAt || "").slice(0, 10),
    }));

  const projects = store.all("portfolioItems").map((i) => ({
    id: i.id,
    title: i.title,
    category: i.category,
    location: i.location || "",
    description: i.description,
    year: i.year || "",
    client: i.client || undefined,
    image: i.image || undefined,
  }));

  return (
    <>
      <Hero />
      <About />
      <Services />
      <WhyChooseUs />
      <Portfolio projects={projects} />
      <ClientLogos />
      <News posts={posts} />
      <CTABanner />
      <ContactCTA />
    </>
  );
}