import Image from "next/image";
import { useState, useEffect } from "react";
import Link from "next/link";
import Head from "next/head";

export default function Home() {
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Carousel photos - mock feed photos showing real spending posts
  const carouselPhotos = [
    { 
      src: "/screenshot mockups/mock feed photos/all-you-can-eat 1.jpg", 
      alt: "All You Can Eat Sushi Post", 
      title: "Sushi Night Out",
      caption: "Finally tried the all-you-can-eat sushi place! 🍣 Worth every penny"
    },
    { 
      src: "/screenshot mockups/mock feed photos/all-you-can-eat 2.webp", 
      alt: "All You Can Eat Restaurant Post", 
      title: "Restaurant Experience",
      caption: "Date night at the buffet = best decision ever 💕"
    },
    { 
      src: "/screenshot mockups/mock feed photos/darth vader saber.webp", 
      alt: "Darth Vader Lightsaber Purchase", 
      title: "Collectible Buy",
      caption: "My wallet felt a disturbance in the force... ⚔️"
    },
    { 
      src: "/screenshot mockups/mock feed photos/kid on beanbag.webp", 
      alt: "Kid on Beanbag Post", 
      title: "Family Purchase",
      caption: "New beanbag chair = instant happiness for the little one!"
    },
    { 
      src: "/screenshot mockups/mock feed photos/nobu receipt.webp", 
      alt: "Nobu Restaurant Receipt", 
      title: "Fine Dining",
      caption: "that nobu bill hit different"
    },
    { 
      src: "/screenshot mockups/mock feed photos/parlay hit.webp", 
      alt: "Sports Betting Win", 
      title: "Parlay Success",
      caption: "PARLAY HIT! 🎯 Lets gooo"
    }
  ];

  const maxSlide = Math.max(0, carouselPhotos.length - 1); // Cycle through single image

  // Auto-advance carousel every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % (maxSlide + 1));
    }, 4000);
    return () => clearInterval(interval);
  }, [maxSlide]);

  // Single-image rotation handled by useEffect above

  return (
    <div className="min-h-screen bg-black text-white">
      <Head>
        <title>Flopp - Ottawa's first ever social network</title>
        <meta name="description" content="Flopp is Ottawa's first ever social network. Connecting you to the best spots, hidden gems, and local stories across the city. From food and nightlife to news and events, discover everything Ottawa truly has to offer — all in one feed." />
      </Head>
      {/* Navigation */}
      <nav className="relative flex justify-between items-center px-6 py-6 md:px-12 border-b border-gray-800/50">
        <span className="text-2xl font-bold text-white">Flopp</span>
        
        {/* Desktop Navigation */}
        <div className="hidden md:flex space-x-8">
          <Link href="/about" className="text-gray-400 hover:text-white transition-colors">About</Link>
          <Link href="/our-story" className="text-gray-400 hover:text-white transition-colors">Our Story</Link>
          <Link href="/terms-of-service" className="text-gray-400 hover:text-white transition-colors">Terms of Service</Link>
          <Link href="/privacy-policy" className="text-gray-400 hover:text-white transition-colors">Privacy Policy</Link>
        </div>

        {/* Mobile Hamburger Button */}
        <button 
          className="block md:hidden text-gray-400 focus:outline-none"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Mobile Menu */}
        <div className={`absolute right-6 top-full mt-2 w-56 bg-black border border-gray-800 rounded-xl transition-all duration-300 shadow-xl z-[9999] md:hidden ${
          mobileMenuOpen 
            ? 'opacity-100 scale-100 pointer-events-auto' 
            : 'opacity-0 scale-95 pointer-events-none'
        }`}>
          <nav className="flex flex-col items-start p-2">
            <Link 
              href="/about" 
              className="block w-full px-4 py-3 rounded-lg hover:bg-gray-800 hover:text-white transition-colors text-gray-400"
              onClick={() => setMobileMenuOpen(false)}
            >
              About
            </Link>
            <Link 
              href="/our-story" 
              className="block w-full px-4 py-3 rounded-lg hover:bg-gray-800 hover:text-white transition-colors text-gray-400"
              onClick={() => setMobileMenuOpen(false)}
            >
              Our Story
            </Link>
            <Link 
              href="/terms-of-service" 
              className="block w-full px-4 py-3 rounded-lg hover:bg-gray-800 hover:text-white transition-colors text-gray-400"
              onClick={() => setMobileMenuOpen(false)}
            >
              Terms of Service
            </Link>
            <Link 
              href="/privacy-policy" 
              className="block w-full px-4 py-3 rounded-lg hover:bg-gray-800 hover:text-white transition-colors text-gray-400"
              onClick={() => setMobileMenuOpen(false)}
            >
              Privacy Policy
            </Link>
          </nav>
        </div>
      </nav>

      {/* Hero Section with Text Left, Image Right */}
      <main className="max-w-7xl mx-auto px-6 py-8 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr] gap-10 items-center">
          {/* Left: Heading and CTA */}
          <div>
            <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">
            Ottawa's first ever social network.
            </h1>
            <p className="text-xl md:text-2xl mb-10 text-gray-400 leading-relaxed max-w-xl">
            Connecting you to the best spots, hidden gems, and local stories across the city. From food and nightlife to news and events, discover everything Ottawa truly has to offer — all in one feed.
            </p>
            <a href="https://tally.so/r/w847xk" className="inline-block bg-purple-600 text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-purple-700 transition-colors">
              Join the Waitlist
            </a>
          </div>

          {/* Right: Rotating Phone Image */}
          <div className="relative w-full flex justify-center">
            <div className="relative overflow-hidden rounded-3xl bg-gray-900 w-[28rem] h-[36rem] md:w-[32rem] md:h-[50rem] group">
              {/* Preload all images */}
              {carouselPhotos.map((photo, index) => (
                <Image
                  key={index}
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  style={{ objectFit: 'cover' }}
                  className={`absolute inset-0 ${
                    index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                  priority={index === 0}
                />
              ))}
              
              {/* Caption overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20 flex justify-center">
                <div className="relative backdrop-blur-md bg-white/10 rounded-lg md:rounded-xl px-3 py-2 md:px-6 md:py-3 border border-white/20 shadow-xl max-w-[calc(100%-2rem)]">
                  {/* Liquid glass effect background */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-white/10 to-transparent rounded-lg md:rounded-xl"></div>
                  <div className="absolute inset-0 bg-gradient-to-tl from-purple-500/20 via-transparent to-blue-500/20 rounded-lg md:rounded-xl animate-pulse"></div>
                  
                  {/* Caption content */}
                  <div className="relative z-10">
                    <p className="text-white text-xs md:text-base font-medium leading-snug drop-shadow-lg text-center break-words">
                      {carouselPhotos[currentSlide].caption}
                    </p>
                  </div>
                  
                  {/* Glass reflection effect */}
                  <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent rounded-t-lg md:rounded-t-xl opacity-50"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 bg-black">
        <div className="text-center">
          <div className="flex flex-wrap justify-center items-center gap-3 text-sm">
            <span className="text-gray-500">&copy; 2025 Flopp Inc. All Rights Reserved</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
