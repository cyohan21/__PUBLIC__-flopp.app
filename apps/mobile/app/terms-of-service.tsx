import React from 'react';
import { ScrollView, Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function TermsScreen() {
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
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Terms of Service</Text>
      <Text style={styles.meta}>Effective Date: August 1, 2025</Text>
      <Text style={styles.meta}>Company: Flopp Inc.</Text>
      <Text style={styles.meta}>Contact: hello@flopp.app</Text>

      <Section title="1. Overview">
        <Text style={styles.text}>
          Flopp is Ottawa's first ever social network where users can discover local spots, share experiences about restaurants, events, and activities, and connect with other Ottawa residents. The app is free to use and designed specifically for the Ottawa community.
        </Text>
      </Section>

      <Section title="2. Eligibility">
        <Text style={styles.text}>
          You must be at least 13 years old to use Flopp. By using the app, you confirm you meet this requirement.
        </Text>
      </Section>

      <Section title="3. Accounts">
        <Text style={styles.text}>
          • An account is required to use Flopp.{"\n"}
          • You can delete your account anytime via settings page. All data will be deleted.
        </Text>
      </Section>

      <Section title="4. Acceptable Use">
        <Text style={styles.text}>
          You agree not to:{"\n"}
          • Use Flopp for illegal or fraudulent purposes.{"\n"}
          • Access data that isn't yours.{"\n"}
          • Resell or reverse-engineer our code.{"\n"}
          • Use bots, scrapers, or automation.{"\n"}
          • Impersonate others or misuse the app.{"\n"}
          • Post content that is harassing, threatening, or violates others' privacy.{"\n"}
          • Share inappropriate or harmful content that violates community standards.
        </Text>
      </Section>

      <Section title="5. User Content & Social Features">
        <Text style={styles.text}>
          You retain ownership of all content you post on Flopp. By posting content, you grant us a license to use, display, and distribute that content within the app and for promotional purposes.
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          You are responsible for all content you post, including:
          {"\n"}• Posts about local Ottawa experiences and recommendations
          {"\n"}• Comments and reactions to others' content
          {"\n"}• Reviews and opinions about local businesses and venues
          {"\n"}• Any personal information you choose to share
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          We may remove content that violates these terms or community guidelines.
        </Text>
      </Section>

      <Section title="6. Data & Privacy">
        <Text style={styles.text}>
          We collect personal data to deliver social features and improve your Ottawa community experience. We may also use this data for advertising purposes as outlined in our Privacy Policy.
        </Text>
      </Section>

      <Section title="7. Advertising & Data Usage">
        <Text style={styles.text}>
          We may use your data, including location preferences, interests, and demographic information, to provide personalized advertising within the app and on third-party platforms. This may include:
          {"\n"}• Targeted ads based on your interests and local preferences
          {"\n"}• Promotional content for Ottawa businesses and services
          {"\n"}• Sponsored posts and local recommendations
          {"\n"}• Analytics to improve our advertising services
        </Text>
      </Section>

      <Section title="8. Service Availability">
        <Text style={styles.text}>
          We may modify or discontinue features at any time. We strive for uptime but can't guarantee uninterrupted service.
        </Text>
      </Section>

      <Section title="9. Intellectual Property">
        <Text style={styles.text}>
          All app content and code belong to Flopp Inc. Do not reuse or reproduce our assets without written permission.
        </Text>
      </Section>

      <Section title="10. Disclaimers">
        <Text style={styles.text}>
          Flopp does not provide financial, tax, or legal advice. Use the app at your own risk. We do not guarantee specific financial results. The social nature of the app means financial information may be shared publicly - use discretion when posting.
        </Text>
      </Section>

      <Section title="11. Limitation of Liability">
        <Text style={styles.text}>
          We are not liable for indirect, incidental, or consequential damages resulting from use of the app, including any financial losses or privacy breaches related to social sharing features.
        </Text>
      </Section>

      <Section title="12. Governing Law & Disputes">
        <Text style={styles.text}>
          These terms are governed by Canadian law. Disputes must be resolved via binding arbitration. Class actions are not allowed.
        </Text>
      </Section>

      <Section title="13. Changes to Terms">
        <Text style={styles.text}>
          We may update these Terms. If major changes occur, we'll notify you in-app or by email. Continued use means acceptance.
        </Text>
      </Section>

      <Section title="14. Account Termination">
        <Text style={styles.text}>
          You may delete your account at any time. We may also terminate accounts that violate these Terms. Note that some content may remain visible to others even after account deletion.
        </Text>
      </Section>

      <Section title="15. Contact">
        <Text style={styles.text}>
          Questions? Email us at hello@flopp.app or visit https://flopp.app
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
