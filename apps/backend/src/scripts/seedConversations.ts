import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Conversation from '../models/convo';
import Message from '../models/message';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URL;
if (!MONGODB_URI) {
    console.error('MONGODB_URI or MONGO_URL environment variable is required');
    process.exit(1);
}

async function seedConversations() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Create conversations with randomuser133
    const conversationsData = [
      {
        memberIds: ['randomuser133', 'user1'], // Assuming 'user1' is the current logged-in user
        messages: [
          { senderId: 'randomuser133', text: 'Hey! How are you doing?' },
          { senderId: 'user1', text: 'I\'m doing great! Thanks for asking.' },
          { senderId: 'randomuser133', text: 'That\'s awesome! Want to hang out sometime?' },
          { senderId: 'user1', text: 'Sure! I\'d love to.' },
          { senderId: 'randomuser133', text: 'Perfect! How about this weekend?' },
        ]
      },
      {
        memberIds: ['randomuser133', 'fakeuser1'],
        messages: [
          { senderId: 'randomuser133', text: 'Hi Alice! Hope you\'re having a good day.' },
          { senderId: 'fakeuser1', text: 'Hey Random! Thanks, you too!' },
          { senderId: 'randomuser133', text: 'I was thinking about that project we discussed.' },
          { senderId: 'fakeuser1', text: 'Yes! I\'ve been working on some ideas.' },
        ]
      },
      {
        memberIds: ['randomuser133', 'fakeuser3'],
        messages: [
          { senderId: 'fakeuser3', text: 'Random! Long time no see!' },
          { senderId: 'randomuser133', text: 'Carol! It\'s been way too long!' },
          { senderId: 'fakeuser3', text: 'We should definitely catch up soon.' },
          { senderId: 'randomuser133', text: 'Absolutely! Let me know when you\'re free.' },
          { senderId: 'fakeuser3', text: 'Will do! 😊' },
        ]
      }
    ];

    for (const convData of conversationsData) {
      // Create or find conversation
      const existingConv = await Conversation.findOne({ memberIds: convData.memberIds });
      
      let conversation;
      if (existingConv) {
        conversation = existingConv;
        console.log(`Conversation between ${convData.memberIds.join(' and ')} already exists`);
      } else {
        conversation = new Conversation({ memberIds: convData.memberIds });
        await conversation.save();
        console.log(`Created conversation between ${convData.memberIds.join(' and ')}`);
      }

      // Add messages if they don't exist
      const existingMessages = await Message.find({ conversationId: conversation._id });
      
      if (existingMessages.length === 0) {
        const messages = convData.messages.map((msg, index) => ({
          conversationId: conversation._id,
          senderId: msg.senderId,
          text: msg.text,
          createdAt: new Date(Date.now() - (convData.messages.length - index) * 60000), // Spread messages over time
        }));

        await Message.insertMany(messages);
        
        // Update last message timestamp
        const lastMessage = messages[messages.length - 1];
        conversation.lastMessageAt = lastMessage.createdAt;
        await conversation.save();
        
        console.log(`Added ${messages.length} messages to conversation`);
      } else {
        console.log(`Messages already exist for this conversation`);
      }
    }

    console.log('Seed completed successfully!');
  } catch (error) {
    console.error('Error seeding conversations:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the seed function
seedConversations();