import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Select Group",
  description: "How Select Group (Pty) Ltd collects, uses and protects your information.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--warm-cream)] pt-28 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-[var(--earth-dark)] mb-2">Privacy Policy</h1>
        <p className="text-[var(--stone-gray)] mb-10">Last updated: {new Date().getFullYear()}</p>

        <div className="space-y-8 text-[var(--stone-gray)] leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">1. Introduction</h2>
            <p>
              Select Group (Pty) Ltd (&ldquo;we&rdquo;, &ldquo;us&rdquo;) respects your privacy and is
              committed to protecting the personal information you share with us. This policy
              explains what we collect and how we use it in line with the Protection of Personal
              Information Act (POPIA).
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">2. Information we collect</h2>
            <p>
              When you submit an enquiry through our website we collect your name, email address,
              phone number, the service you are interested in, and any message you provide. If you
              become a client, we also maintain project, quotation and invoicing records.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">3. How we use your information</h2>
            <p>
              We use your information to respond to enquiries, prepare quotations and proposals,
              deliver engineering services, manage projects, and meet our legal and regulatory
              obligations. We do not sell your personal information.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">4. Security</h2>
            <p>
              We take reasonable technical and organisational measures to protect your information
              against loss, misuse and unauthorised access.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">5. Your rights</h2>
            <p>
              You may request access to, correction of, or deletion of your personal information by
              contacting us at{" "}
              <a href="mailto:info@selectgroup.co.za" className="text-[var(--clay-brown)] underline">
                info@selectgroup.co.za
              </a>.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[var(--earth-dark)] mb-2">6. Contact</h2>
            <p>
              Select Group (Pty) Ltd, Suite 108, Nelmed Building, Nelspruit, Mpumalanga, South
              Africa. Phone: +27 13 347 0200.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}