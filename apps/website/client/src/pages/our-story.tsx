import Head from "next/dist/shared/lib/head";
import Link from "next/link";

export default function OurStory() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Head>
        <title>Our Story</title>
        <meta name="description" content="Our story behind Flopp, Ottawa's first ever social network." />
      </Head>
      {/* Navigation */}
      <nav className="flex justify-between items-center px-6 py-6 md:px-12 bg-black">
        <Link href="/" className="flex items-center space-x-2">
          <span className="text-2xl font-bold text-white">Flopp</span>
        </Link>
        <div className="flex items-center space-x-8">
          <div className="hidden md:flex space-x-8">
            <Link href="/about" className="text-gray-400 hover:text-white transition-colors">About</Link>
            <Link href="/our-story" className="text-gray-400 hover:text-white transition-colors font-semibold">Our Story</Link>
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
          <h1 className="text-4xl font-bold text-white mb-4">Our Story</h1>
          <div className="text-gray-400 mb-8">
            <p>The journey behind Ottawa's first social network</p>
            <p>Last updated: January 2025</p>
          </div>

          <Section title="How It All Started">
            <p>
            As someone who is born and raised in Ottawa, I noticed that over the past few years, there was a consistent rhetoric being pushed about Ottawa: it's boring. There's nothing to do, nowhere to go, and nobody new to hang out with. 
            </p>
            <p>
            This was something that even I, originally believed. However, after truly seeing what Ottawa has to offer, I knew that this wasn't true something was missing. Despite being Canada's capital and home to incredible local businesses, hidden gems, and vibrant communities, there wasn't a dedicated space for the people of Ottawa to truly connect and share what makes our city special.
            </p>
            <p>
              I saw friends constantly asking "where should we go for dinner?" or "what's happening this weekend?" in group chats. I watched amazing local businesses struggle to reach their community. I realized that Ottawa needed something built specifically for us — by someone who understands what makes this city unique.
            </p>
            <p>
              That's when the idea for Flopp was born. Not another generic social platform, but Ottawa's first ever social network, designed from the ground up to help locals discover, connect, and make the most of everything our amazing city has to offer.
            </p>
          </Section>

          <Section title="My Vision">
            <p>
              I envision Ottawa as a city where no great restaurant goes undiscovered, no amazing event flies under the radar, and no resident feels disconnected from their community. Flopp is my attempt to bridge that gap.
            </p>
            <p>
              My vision is simple: create a platform where every Ottawa resident — whether you've lived here for decades or just moved to the city — can easily discover the best spots, connect with like-minded locals, and share authentic experiences that help our entire community thrive.
            </p>
            <p>
              I believe that when locals have a dedicated space to share their favorite hidden gems and genuine experiences, everyone benefits. Local businesses get more visibility, residents discover amazing places they never knew existed, and our city becomes more connected and vibrant.
            </p>
          </Section>

          <Section title="The Mission">
            <p>
              <strong>Make Ottawa fun again.</strong> That's not just our tagline — it's our core mission.
            </p>
            <p>
              I'm building Flopp to solve real problems I see in our community:
            </p>
            <ul>
              <li><strong>Discovery:</strong> Help residents find the best local spots, from hole-in-the-wall restaurants to underground events</li>
              <li><strong>Connection:</strong> Create meaningful relationships between Ottawa residents who share similar interests</li>
              <li><strong>Authenticity:</strong> Provide a platform for genuine, local experiences rather than generic reviews</li>
              <li><strong>Community Support:</strong> Give local businesses a direct line to their neighborhood customers</li>
              <li><strong>Local Pride:</strong> Celebrate what makes Ottawa special and foster genuine pride in our city</li>
            </ul>
          </Section>

          <Section title="Why Ottawa Deserves Better">
            <p>
              Ottawa is incredible. We have aamzing restaurants, beautiful outdoor spaces, rich cultural experiences, and some of the most interesting people in Canada. But for too long, we've relied on generic platforms that treat our city like any other place.
            </p>
            <p>
              Other cities have their dedicated platforms and communities. Ottawa deserves that too. We deserve a space built specifically for our unique culture, our distinct neighborhoods, our local businesses, and our community needs.
            </p>
            <p>
              Flopp isn't trying to compete with global social networks. We're building something different — something local, authentic, and designed specifically for the people who call Ottawa home.
            </p>
          </Section>

          <Section title="Where We're Headed">
            <p>
              This is just the beginning. I'm committed to growing Flopp into the essential platform for Ottawa community life. Here's where we're heading:
            </p>
            <ul>
              <li><strong>Deeper Local Integration:</strong> Partnerships with local businesses, event organizers, and community groups</li>
              <li><strong>Enhanced Discovery:</strong> Advanced features to help you find exactly what you're looking for, when you're looking for it</li>
              <li><strong>Community Events:</strong> Native tools for organizing and discovering local meetups, events, and gatherings</li>
              <li><strong>Neighborhood Focus:</strong> Hyper-local features that celebrate the unique character of each Ottawa neighborhood</li>
              <li><strong>Real-Time Updates:</strong> Stay current with what's happening across the city in real-time</li>
            </ul>
            <p>
              My goal is simple: make Flopp so useful and authentic that it becomes an essential part of living in Ottawa. I want every resident to feel more connected to their city and their community because of what we're building together.
            </p>
          </Section>

          <Section title="Join the Journey">
            <p>
              Building Ottawa's first social network isn't something I can do alone. It requires input, feedback, and genuine participation from the community we're serving.
            </p>
            <p>
              Whether you're a longtime Ottawa resident with decades of local knowledge, a newcomer looking to connect, a local business owner wanting to reach your community, or someone who simply believes Ottawa deserves better — I want to hear from you.
            </p>
            <p className="mt-10">
              <strong>Let's make Ottawa fun again.</strong>
            </p>
            <div className="flex flex-col sm:flex-row gap-4 mt-4">
              <a 
                href="https://tally.so/r/w847xk" 
                className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors text-center"
              >
                Join the Waitlist
              </a>
              <a 
                href="mailto:hello@flopp.app" 
                className="inline-block border border-purple-600 text-purple-600 hover:bg-purple-600 hover:text-white px-6 py-3 rounded-lg transition-colors text-center"
              >
                Share Your Ideas
              </a>
            </div>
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