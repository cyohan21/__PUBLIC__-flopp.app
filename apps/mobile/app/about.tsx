import React from 'react';
import { ScrollView, Text, View, StyleSheet, Linking, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function AboutScreen() {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={[styles.container, { flexGrow: 1 }]}>
        <Text style={styles.title}>About Flopp</Text>
        <Text style={styles.meta}>Version 1.0.0</Text>
        <Text style={styles.meta}>Last updated: August 1, 2025</Text>

        <Section title="What is Flopp?">
          <Text style={styles.text}>
            Flopp is Ottawa's first ever social network, connecting you to the best spots, hidden gems, and local stories across the city. From food and nightlife to news and events, discover everything Ottawa truly has to offer — all in one feed.
          </Text>
          <Text style={[styles.text, { marginTop: 8 }]}>
            Whether you're discovering new restaurants, sharing your favorite local experiences, or connecting with fellow Ottawans who share your interests — Flopp is where the capital's community comes together.
          </Text>
        </Section>

        <Section title="Our Mission">
          <Text style={styles.text}>
            We're making Ottawa fun again by building the city's first dedicated social platform. Flopp was created to help locals discover hidden gems, share authentic experiences, and build meaningful connections within our amazing capital city community.
          </Text>
        </Section>

        <Section title="What Makes Flopp Different">
          <Text style={styles.text}>
            • Local Focus: Exclusively designed for Ottawa residents and visitors{"\n"}
            • Real Experiences: Share authentic reviews and experiences from real locals{"\n"}
            • Hidden Gems: Discover spots that only Ottawa insiders know about{"\n"}
            • Community-Driven: Connect with fellow Ottawans who share your interests{"\n"}
            • Real-Time Updates: Stay current with what's happening around the city
          </Text>
        </Section>

        <Section title="What You Can Discover">
          <Text style={styles.text}>
            • Food & Dining: Find the best restaurants, cafes, and hidden food gems{"\n"}
            • Nightlife & Events: Stay updated on the hottest bars, clubs, and events{"\n"}
            • Local News: Get the real scoop on what's happening in Ottawa{"\n"}
            • Shopping & Services: Discover local businesses and unique shops{"\n"}
            • Outdoor Activities: Find the best parks, trails, and seasonal activities{"\n"}
            • Cultural Experiences: Museums, galleries, festivals, and local culture
          </Text>
        </Section>

        <Section title="Who We Are">
          <Text style={styles.text}>
            Flopp is developed by Flopp Inc., a team of Ottawa locals passionate about building stronger community connections in our capital city. We believe that great cities are built on strong local communities, and we're here to help Ottawans discover, connect, and make the most of everything our amazing city has to offer.
          </Text>
        </Section>

        <Section title="Get in Touch">
          <Text style={styles.text}>
            Questions, feedback, or want to share your Ottawa story?
            {"\n\n"}
            📧 hello@flopp.app{"\n"}
            🌐 https://flopp.app
          </Text>
          <Text style={styles.link} onPress={() => Linking.openURL('mailto:hello@flopp.app')}>
            Contact Us
          </Text>
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: '#000',
  },
  container: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 40,
    backgroundColor: '#000',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
    color: '#fff',
  },
  meta: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 2,
  },
  section: {
    marginTop: 25,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
    color: '#fff',
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    color: '#d1d5db',
  },
  link: {
    marginTop: 10,
    fontSize: 16,
    color: '#6D28D9',
    textDecorationLine: 'underline',
  },
  backButton: {
    width: 40,
    height: 40,
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
