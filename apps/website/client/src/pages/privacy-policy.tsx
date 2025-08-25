import Head from "next/dist/shared/lib/head";
import Link from "next/link";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Head>
        <title>Privacy Policy</title>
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
            <Link href="/terms-of-service" className="text-gray-400 hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/privacy-policy" className="text-gray-400 hover:text-white transition-colors font-semibold">Privacy Policy</Link>
          </div>
          <Link href="/" className="text-purple-600 hover:text-purple-700 transition-colors">
            ← Home
          </Link>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="prose prose-lg max-w-none">
          <h1 className="text-4xl font-bold text-white mb-4">Privacy Policy</h1>
          <div className="text-gray-400 mb-8">
            <p>Effective Date: August 1, 2025</p>
            <p>Company: Flopp Inc.</p>
            <p>Contact: hello@flopp.app</p>
          </div>

          <Section title="1. What This Policy Covers">
            <p>
              This Privacy Policy explains how we collect, use, store, and share your data when you use Flopp.app ("Flopp", "we", "our", or "us"), Ottawa's first ever social network where users discover local spots, share experiences, and connect with the Ottawa community. By using the app, you agree to this policy.
            </p>
          </Section>

          <Section title="2. What We Collect">
            <p>When you use Flopp, we may collect the following types of information:</p>
            <ul>
              <li><strong>Personal Information:</strong> email address, name, username, profile information, login provider info.</li>
              <li><strong>Social Content:</strong> posts about Ottawa experiences, comments, reactions, reviews, and other user-generated content.</li>
              <li><strong>Device & Usage Info:</strong> device type, OS, app version, screen views, interactions, and engagement metrics.</li>
              <li><strong>Location & Preferences:</strong> Ottawa area preferences, interests, and demographic information for personalized content and ads.</li>
            </ul>
            <p>
              <strong>Note:</strong> We do not collect precise real-time location data without your explicit consent. Location information is limited to Ottawa-area preferences and general location for relevant local content.
            </p>
          </Section>

          <Section title="3. How We Use Your Data">
            <p>We use your data to:</p>
            <ul>
              <li>Deliver social features and content sharing</li>
              <li>Enable user interactions and community features</li>
              <li>Display user posts and Ottawa local experiences</li>
              <li>Provide personalized recommendations for Ottawa businesses and events</li>
              <li>Improve app experience and troubleshoot bugs</li>
              <li>Communicate with you about updates or support</li>
              <li>Analyze usage patterns and engagement metrics</li>
            </ul>
          </Section>

          <Section title="4. Advertising & Data Usage">
            <p>
              We may use your data for advertising purposes, including:
            </p>
            <ul>
              <li><strong>Personalized Ads:</strong> Show relevant ads based on your interests, local preferences, and demographic information</li>
              <li><strong>Local Business Promotion:</strong> Recommend Ottawa businesses, services, or sponsored local content</li>
              <li><strong>Cross-Platform Advertising:</strong> Use your data to show ads on third-party platforms and social media</li>
              <li><strong>Analytics:</strong> Analyze advertising performance and user engagement</li>
            </ul>
            <p>
              You can opt out of personalized advertising in your account settings, though you may still see general ads.
            </p>
          </Section>

          <Section title="5. How We Share Your Data">
            <p>We do not sell your personal data.</p>
            <p>We may share data only with:</p>
            <ul>
              <li>Trusted third parties (OpenAI, Firebase, advertising partners, etc.)</li>
              <li>Legal authorities if required</li>
              <li>A buyer if we sell or merge the business</li>
              <li>Other users (only content you choose to share publicly)</li>
            </ul>
            <p>
              <strong>Public Content:</strong> When you post spending stories, debt callouts, or other content publicly, it may be visible to other users and potentially indexed by search engines.
            </p>
          </Section>

          <Section title="6. How We Protect Your Data">
            <p>
              We use encryption, secure APIs, and best practices to protect your information.
              No system is 100% secure, so please use strong passwords and keep your account info safe.
            </p>
            <p>
              <strong>Social Sharing Risks:</strong> Be aware that publicly shared financial information may be seen by others and could potentially be used maliciously. Use discretion when posting.
            </p>
          </Section>

          <Section title="7. Your Rights">
            <p>You may have the right to:</p>
            <ul>
              <li>Access your data</li>
              <li>Request deletion or correction</li>
              <li>Withdraw consent</li>
              <li>Opt out of personalized advertising</li>
              <li>Control what content is shared publicly</li>
            </ul>
            <p>
              You can delete your account anytime via settings or by emailing hello@flopp.app. Note that some publicly shared content may remain visible to others.
            </p>
          </Section>

          <Section title="8. Children's Privacy">
            <p>
              Flopp is not intended for children under 13.
              If we learn that we have collected data from a child under 13, we will delete it promptly.
            </p>
          </Section>

          <Section title="9. Data Retention">
            <p>
              We retain your data while your account is active.
              After deletion, data will be removed from live systems within 30 days (some backups may remain temporarily).
              Publicly shared content may remain visible to others even after account deletion.
            </p>
          </Section>



          <Section title="10. Changes to This Policy">
            <p>
              We may update this policy from time to time. If there are significant changes, we'll notify you via the app or email.
            </p>
          </Section>

          <Section title="11. Contact Us">
            <p>
              Questions? Email us at hello@flopp.app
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