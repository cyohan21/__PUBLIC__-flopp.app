import Head from "next/dist/shared/lib/head";
import Link from "next/link";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Head>
        <title>Terms of Service</title>
      </Head>
      {/* Navigation */}
      <nav className="flex justify-between items-center px-6 py-6 md:px-12 bg-black">
        <Link href="/" className="flex items-center space-x-2">
          <span className="text-2xl font-bold text-white">Flopp</span>
        </Link>
        <div className="flex items-center space-x-8">
          <div className="hidden md:flex space-x-8">
            <Link href="/about" className="text-gray-400 hover:text-white transition-colors">About</Link>
            <Link href="/our-story" className="text-gray-400 hover:text-white transition-colors">Our Story</Link>
            <Link href="/terms-of-service" className="text-gray-400 hover:text-white transition-colors font-semibold">Terms of Service</Link>
            <Link href="/privacy-policy" className="text-gray-400 hover:text-white transition-colors">Privacy Policy</Link>
          </div>
          <Link href="/" className="text-purple-600 hover:text-purple-700 transition-colors">
            ← Home
          </Link>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="prose prose-lg max-w-none">
          <h1 className="text-4xl font-bold text-white mb-4">Terms of Service</h1>
          <div className="text-gray-400 mb-8">
            <p>Effective Date: August 1, 2025</p>
            <p>Company: Flopp Inc.</p>
            <p>Contact: hello@flopp.app</p>
          </div>

          <Section title="1. Overview">
            <p>
              Flopp is Ottawa's first ever social network where users can discover local spots, share experiences about restaurants, events, and activities, and connect with other Ottawa residents. The app is free to use and designed specifically for the Ottawa community.
            </p>
          </Section>

          <Section title="2. Eligibility">
            <p>
              You must be at least 13 years old to use Flopp. By using the app, you confirm you meet this requirement.
            </p>
          </Section>

          <Section title="3. Accounts">
            <ul>
              <li>An account is required to use Flopp.</li>
              <li>You can delete your account anytime via settings page. All data will be deleted.</li>
            </ul>
          </Section>

          <Section title="4. Acceptable Use">
            <p>You agree not to:</p>
            <ul>
              <li>Use Flopp for illegal or fraudulent purposes.</li>
              <li>Access data that isn't yours.</li>
              <li>Resell or reverse-engineer our code.</li>
              <li>Use bots, scrapers, or automation.</li>
              <li>Impersonate others or misuse the app.</li>
              <li>Post content that is harassing, threatening, or violates others' privacy.</li>
              <li>Share inappropriate or harmful content that violates community standards.</li>
            </ul>
          </Section>

          <Section title="5. User Content & Social Features">
            <p>
              You retain ownership of all content you post on Flopp. By posting content, you grant us a license to use, display, and distribute that content within the app and for promotional purposes.
            </p>
            <p>
              You are responsible for all content you post, including:
            </p>
            <ul>
              <li>Posts about local Ottawa experiences and recommendations</li>
              <li>Comments and reactions to others' content</li>
              <li>Reviews and opinions about local businesses and venues</li>
              <li>Any personal information you choose to share</li>
            </ul>
            <p>
              We may remove content that violates these terms or community guidelines.
            </p>
          </Section>

          <Section title="6. Data & Privacy">
            <p>
              We collect personal data to deliver social features and improve your Ottawa community experience. We may also use this data for advertising purposes as outlined in our Privacy Policy.
            </p>
            <p>
              Please refer to our <Link href="/privacy-policy" className="transition-colors" style={{color: '#792BFF'}} onMouseEnter={(e) => e.currentTarget.style.color = '#6B21A3'} onMouseLeave={(e) => e.currentTarget.style.color = '#792BFF'}>Privacy Policy</Link> for more details on how we handle and protect your data.
            </p>
          </Section>

          <Section title="7. Advertising & Data Usage">
            <p>
              We may use your data, including location preferences, interests, and demographic information, to provide personalized advertising within the app and on third-party platforms. This may include:
            </p>
            <ul>
              <li>Targeted ads based on your interests and local preferences</li>
              <li>Promotional content for Ottawa businesses and services</li>
              <li>Sponsored posts and local recommendations</li>
              <li>Analytics to improve our advertising services</li>
            </ul>

          </Section>

          <Section title="8. Service Availability">
            <p>
              We may modify or discontinue features at any time. We strive for uptime but can't guarantee uninterrupted service.
            </p>
          </Section>

          <Section title="9. Intellectual Property">
            <p>
              All app content and code belong to Flopp Inc. Do not reuse or reproduce our assets without written permission.
            </p>
          </Section>

          <Section title="10. Disclaimers">
            <p>
              Flopp does not provide financial, tax, or legal advice. Use the app at your own risk. We do not guarantee specific financial results. The social nature of the app means financial information may be shared publicly - use discretion when posting.
            </p>
          </Section>

          <Section title="11. Limitation of Liability">
            <p>
              We are not liable for indirect, incidental, or consequential damages resulting from use of the app, including any financial losses or privacy breaches related to social sharing features.
            </p>
          </Section>

          <Section title="12. Governing Law & Disputes">
            <p>
              These terms are governed by Canadian law. Disputes must be resolved via binding arbitration. Class actions are not allowed.
            </p>
          </Section>

          <Section title="13. Changes to Terms">
            <p>
              We may update these Terms. If major changes occur, we'll notify you in-app or by email. Continued use means acceptance.
            </p>
          </Section>

          <Section title="14. Account Termination">
            <p>
              You may delete your account at any time. We may also terminate accounts that violate these Terms. Note that some content may remain visible to others even after account deletion.
            </p>
          </Section>

          <Section title="15. Contact">
            <p>
              Questions? Email us at hello@flopp.app or visit https://flopp.app
            </p>
          </Section>
        </div>
      </div>

      {/* Copyright */}
      <div className="text-center py-8">
        <p className="text-gray-400">&copy; 2025 Flopp Inc. All Rights Reserved</p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-2xl font-semibold text-white mb-4">{title}</h2>
      <div className="text-gray-300 space-y-4">
        {children}
      </div>
          </div>
    );
} 