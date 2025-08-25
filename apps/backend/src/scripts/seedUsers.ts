import dotenv from 'dotenv';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';

dotenv.config();

async function seedUsers() {
  try {
    console.log('Seeding test users...');

    const users = [
      {
        name: 'Random User',
        username: 'randomuser133',
        phoneNumber: '+1234567890',
        email: 'randomuser133@example.com'
      },
      {
        name: 'Alice Johnson',
        username: 'fakeuser1',
        phoneNumber: '+1234567891',
        email: 'fakeuser1@example.com'
      },
      {
        name: 'Bob Smith',
        username: 'fakeuser2',
        phoneNumber: '+1234567892',
        email: 'fakeuser2@example.com'
      },
      {
        name: 'Carol Williams',
        username: 'fakeuser3',
        phoneNumber: '+1234567893',
        email: 'fakeuser3@example.com'
      },
      {
        name: 'David Brown',
        username: 'fakeuser4',
        phoneNumber: '+1234567894',
        email: 'fakeuser4@example.com'
      },
      {
        name: 'Emma Davis',
        username: 'fakeuser5',
        phoneNumber: '+1234567895',
        email: 'fakeuser5@example.com'
      },
      {
        name: 'Frank Miller',
        username: 'fakeuser6',
        phoneNumber: '+1234567896',
        email: 'fakeuser6@example.com'
      },
      {
        name: 'Grace Wilson',
        username: 'fakeuser7',
        phoneNumber: '+1234567897',
        email: 'fakeuser7@example.com'
      },
      {
        name: 'Henry Moore',
        username: 'fakeuser8',
        phoneNumber: '+1234567898',
        email: 'fakeuser8@example.com'
      },
      {
        name: 'Jessica Martinez',
        username: 'fakeuser10',
        phoneNumber: '+1234567899',
        email: 'fakeuser10@example.com'
      }
    ];

    for (const userData of users) {
      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { username: userData.username },
            { email: userData.email },
            { phoneNumber: userData.phoneNumber }
          ]
        }
      });

      if (existingUser) {
        console.log(`User ${userData.username} already exists, skipping...`);
        continue;
      }

      // Create user
      const user = await prisma.user.create({
        data: {
          name: userData.name,
          username: userData.username,
          phoneNumber: userData.phoneNumber,
          email: userData.email,
          emailVerified: true,
          phoneNumberVerified: true,
          walkthroughCompleted: true
        }
      });

      console.log(`Created user: ${user.username} (${user.name})`);

      // Create account record for authentication
      const seedPassword = process.env.SEED_USER_PASSWORD;
      if (!seedPassword) {
        console.warn('SEED_USER_PASSWORD environment variable not set, skipping user creation');
        continue;
      }
      const hashedPassword = await bcrypt.hash(seedPassword, 12);
      
      await prisma.account.create({
        data: {
          accountId: user.phoneNumber,
          providerId: 'phone',
          userId: user.id,
          password: hashedPassword
        }
      });

      console.log(`Created account for: ${user.username}`);
    }

    console.log('✅ User seeding completed!');
  } catch (error) {
    console.error('❌ Error seeding users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
seedUsers();