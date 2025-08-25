import React from 'react';
import { ScrollView, Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function PrivacyScreen() {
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
        <Text style={styles.title}>Privacy Policy</Text>
      <Text style={styles.meta}>Effective Date: August 1, 2025</Text>
      <Text style={styles.meta}>Company: Flopp Inc.</Text>
      <Text style={styles.meta}>Contact: hello@flopp.app</Text>

      <Section title="1. What This Policy Covers">
        <Text style={styles.text}>
          This Privacy Policy explains how we collect, use, store, and share your data when you use Flopp.app ("Flopp", "we", "our", or "us"), Ottawa's first ever social network where users discover local spots, share experiences, and connect with the Ottawa community. By using the app, you agree to this policy.
        </Text>
      </Section>

      <Section title="2. What We Collect">
        <Text style={styles.text}>
          When you use Flopp, we may collect the following types of information:
          {"\n\n"}• Personal Information: email address, name, username, profile information, login provider info.{"\n"}
          • Social Content: posts about Ottawa experiences, comments, reactions, reviews, and other user-generated content.{"\n"}
          • Device & Usage Info: device type, OS, app version, screen views, interactions, and engagement metrics.{"\n"}
          • Location & Preferences: Ottawa area preferences, interests, and demographic information for personalized content and ads.
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          Note: We do not collect precise real-time location data without your explicit consent. Location information is limited to Ottawa-area preferences and general location for relevant local content.
        </Text>
      </Section>

      <Section title="3. How We Use Your Data">
        <Text style={styles.text}>
          We use your data to:{"\n"}
          • Deliver social features and content sharing{"\n"}
          • Enable user interactions and community features{"\n"}
          • Display user posts and Ottawa local experiences{"\n"}
          • Provide personalized recommendations for Ottawa businesses and events{"\n"}
          • Improve app experience and troubleshoot bugs{"\n"}
          • Communicate with you about updates or support{"\n"}
          • Analyze usage patterns and engagement metrics
        </Text>
      </Section>

      <Section title="4. Advertising & Data Usage">
        <Text style={styles.text}>
          We may use your data for advertising purposes, including:
          {"\n"}• Personalized Ads: Show relevant ads based on your interests, local preferences, and demographic information
          {"\n"}• Local Business Promotion: Recommend Ottawa businesses, services, or sponsored local content
          {"\n"}• Cross-Platform Advertising: Use your data to show ads on third-party platforms and social media
          {"\n"}• Analytics: Analyze advertising performance and user engagement
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          You can opt out of personalized advertising in your account settings, though you may still see general ads.
        </Text>
      </Section>

      <Section title="5. How We Share Your Data">
        <Text style={styles.text}>
          We do not sell your personal data.{"\n\n"}
          We may share data only with:{"\n"}
          • Trusted third parties (OpenAI, Firebase, advertising partners, etc.){"\n"}
          • Legal authorities if required{"\n"}
          • A buyer if we sell or merge the business{"\n"}
          • Other users (only content you choose to share publicly)
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          Public Content: When you post Ottawa experiences, reviews, or other content publicly, it may be visible to other users and potentially indexed by search engines.
        </Text>
      </Section>

      <Section title="6. How We Protect Your Data">
        <Text style={styles.text}>
          We use encryption, secure APIs, and best practices to protect your information.
          No system is 100% secure, so please use strong passwords and keep your account info safe.
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          Social Sharing Risks: Be aware that publicly shared financial information may be seen by others and could potentially be used maliciously. Use discretion when posting.
        </Text>
      </Section>

      <Section title="7. Your Rights">
        <Text style={styles.text}>
          You may have the right to:{"\n"}
          • Access your data{"\n"}
          • Request deletion or correction{"\n"}
          • Withdraw consent{"\n"}
          • Opt out of personalized advertising{"\n"}
          • Control what content is shared publicly
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          You can delete your account anytime via settings or by emailing hello@flopp.app. Note that some publicly shared content may remain visible to others.
        </Text>
      </Section>

      <Section title="8. Children's Privacy">
        <Text style={styles.text}>
          Flopp is not intended for children under 13.
          If we learn that we have collected data from a child under 13, we will delete it promptly.
        </Text>
      </Section>

      <Section title="9. Data Retention">
        <Text style={styles.text}>
          We retain your data while your account is active.
          After deletion, data will be removed from live systems within 30 days (some backups may remain temporarily).
          Publicly shared content may remain visible to others even after account deletion.
        </Text>
      </Section>

      <Section title="10. Changes to This Policy">
        <Text style={styles.text}>
          We may update this policy from time to time. If there are significant changes, we'll notify you via the app or email.
        </Text>
      </Section>

      <Section title="11. Contact Us">
        <Text style={styles.text}>
          Questions? Email us at hello@flopp.app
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
