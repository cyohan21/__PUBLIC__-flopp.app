import Head from "next/dist/shared/lib/head";
import Link from "next/link";

export default function About() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Head>
        <title>About</title>
      </Head>
      {/* Navigation */}
      <nav className="flex justify-between items-center px-6 py-6 md:px-12 bg-black">
        <Link href="/" className="flex items-center space-x-2">
          <span className="text-2xl font-bold text-white">Flopp</span>
        </Link>
        <div className="flex items-center space-x-8">
          <div className="hidden md:flex space-x-8">
            <Link href="/about" className="text-gray-400 hover:text-white transition-colors font-semibold">About</Link>
            <Link href="/our-story" className="text-gray-400 hover:text-white transition-colors">Our Story</Link>
            <Link href="/terms-of-service" className="text-gray-400 hover:text-white transition-colors">Terms of Service</Link>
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
          <h1 className="text-4xl font-bold text-white mb-4">About Flopp</h1>
          <div className="text-gray-400 mb-8">
            <p>Version 1.0.0</p>
            <p>Last updated: August 1, 2025</p>
            <p>Created by: <a href="https://www.linkedin.com/in/cyohan21/" className="text-purple-600 hover:text-purple-700 transition-colors">Caleb Yohannes</a></p>
          </div>

          <Section title="What is Flopp?">
            <p>
              Flopp is Ottawa's first ever social network, connecting you to the best spots, hidden gems, and local stories across the city. From food and nightlife to news and events, discover everything Ottawa truly has to offer — all in one feed.
            </p>
            <p>
              Whether you're discovering new restaurants, sharing your favorite local experiences, or connecting with fellow Ottawans who share your interests — Flopp is where the capital's community comes together.
            </p>
          </Section>

          <Section title="Our Mission">
            <p>
              We're making Ottawa fun again by building the city's first dedicated social platform. Flopp was created to help locals discover hidden gems, share authentic experiences, and build meaningful connections within our amazing capital city community.
            </p>
          </Section>

          <Section title="What Makes Flopp Different">
            <ul>
              <li><strong>Local Focus:</strong> Exclusively designed for Ottawa residents and visitors</li>
              <li><strong>Real Experiences:</strong> Share authentic reviews and experiences from real locals</li>
              <li><strong>Hidden Gems:</strong> Discover spots that only Ottawa insiders know about</li>
              <li><strong>Community-Driven:</strong> Connect with fellow Ottawans who share your interests</li>
              <li><strong>Real-Time Updates:</strong> Stay current with what's happening around the city</li>
            </ul>
          </Section>

          <Section title="What You Can Discover">
            <ul>
              <li><strong>Food & Dining:</strong> Find the best restaurants, cafes, and hidden food gems</li>
              <li><strong>Nightlife & Events:</strong> Stay updated on the hottest bars, clubs, and events</li>
              <li><strong>Local News:</strong> Get the real scoop on what's happening in Ottawa</li>
              <li><strong>Shopping & Services:</strong> Discover local businesses and unique shops</li>
              <li><strong>Outdoor Activities:</strong> Find the best parks, trails, and seasonal activities</li>
              <li><strong>Cultural Experiences:</strong> Museums, galleries, festivals, and local culture</li>
            </ul>
          </Section>

          <Section title="Who We Are">
            <p>
              Flopp is developed by Flopp Inc., a team of Ottawa locals passionate about building stronger community connections in our capital city. We believe that great cities are built on strong local communities, and we're here to help Ottawans discover, connect, and make the most of everything our amazing city has to offer.
            </p>
          </Section>

          <Section title="Get in Touch">
            <p>Questions, feedback, or want to share your Ottawa story?</p>
            <p className="mt-4 mb-4">
              📧 <a href="mailto:hello@flopp.app" className="text-purple-600 hover:text-purple-700 transition-colors">hello@flopp.app</a><br />
              🌐 <a href="https://flopp.app" className="text-purple-600 hover:text-purple-700 transition-colors">https://flopp.app</a>
            </p>
            <a 
              href="mailto:hello@flopp.app" 
              className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Contact Us
            </a>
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