import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Select Group",
  description: "Terms and conditions for using the Select Group website and services.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--warm-cream)] pt-28 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-[var(--earth-dark)] mb-2">Terms of Service</h1>
        <p className="text-[var(--stone-gray)] mb-10">Last updated: {new Date().getFullYear()}</p>

        <div className="space-y-8 text-[var(--stone-gray)] leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">1. Agreement</h2>
            <p>
              By accessing or using the Select Group (Pty) Ltd website and services, you agree to be
              bound by these terms. If you do not agree, please do not use the site.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">2. Services</h2>
            <p>
              Select Group provides consulting civil and structural engineering services. The scope,
              fees and deliverables for any project are governed by a separate written agreement,
              quotation or proposal accepted by the client.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">3. Professional advice</h2>
            <p>
              Information on this website is for general purposes only and does not constitute
              professional engineering advice. All engineering work is carried out by registered
              professionals and must be verified by a registered engineer before use.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">4. Intellectual property</h2>
            <p>
              All content, drawings, marks and materials on this site are the property of Select
              Group or its licensors and may not be reproduced without written permission.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">5. Limitation of liability</h2>
            <p>
              To the extent permitted by law, Select Group is not liable for any indirect or
              consequential loss arising from use of this website.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">6. Contact</h2>
            <p>
              Questions about these terms can be sent to{" "}
              <a href="mailto:info@selectgroup.co.za" className="text-[var(--clay-brown)] underline">
                info@selectgroup.co.za
              </a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}