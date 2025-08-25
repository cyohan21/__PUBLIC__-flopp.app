import AsyncStorage from '@react-native-async-storage/async-storage';

const DAILY_POST_LIMIT = 5;
const POSTS_COUNT_KEY = 'daily_posts_count';
const LAST_POST_DATE_KEY = 'last_post_date';

export interface DailyPostLimit {
  canPost: boolean;
  postsToday: number;
  remainingPosts: number;
  message?: string;
}

export const checkDailyPostLimit = async (): Promise<DailyPostLimit> => {
  try {
    const today = new Date().toDateString();
    const lastPostDate = await AsyncStorage.getItem(LAST_POST_DATE_KEY);
    const postsCountStr = await AsyncStorage.getItem(POSTS_COUNT_KEY);
    
    let postsToday = 0;
    
    // If it's a new day, reset the counter
    if (lastPostDate !== today) {
      await AsyncStorage.setItem(LAST_POST_DATE_KEY, today);
      await AsyncStorage.setItem(POSTS_COUNT_KEY, '0');
      postsToday = 0;
    } else {
      postsToday = postsCountStr ? parseInt(postsCountStr, 10) : 0;
    }
    
    const remainingPosts = DAILY_POST_LIMIT - postsToday;
    const canPost = postsToday < DAILY_POST_LIMIT;
    
    return {
      canPost,
      postsToday,
      remainingPosts,
      message: canPost 
        ? undefined 
        : `You've reached your daily limit of ${DAILY_POST_LIMIT} posts. Try again tomorrow!`
    };
  } catch (error) {
    console.error('Error checking daily post limit:', error);
    // In case of error, allow posting to not block users
    return {
      canPost: true,
      postsToday: 0,
      remainingPosts: DAILY_POST_LIMIT
    };
  }
};

export const incrementDailyPostCount = async (): Promise<void> => {
  try {
    const today = new Date().toDateString();
    const lastPostDate = await AsyncStorage.getItem(LAST_POST_DATE_KEY);
    const postsCountStr = await AsyncStorage.getItem(POSTS_COUNT_KEY);
    
    let postsToday = 0;
    
    // If it's a new day, start fresh
    if (lastPostDate !== today) {
      await AsyncStorage.setItem(LAST_POST_DATE_KEY, today);
      postsToday = 0;
    } else {
      postsToday = postsCountStr ? parseInt(postsCountStr, 10) : 0;
    }
    
    // Increment the count
    const newCount = postsToday + 1;
    await AsyncStorage.setItem(POSTS_COUNT_KEY, newCount.toString());
  } catch (error) {
    console.error('Error incrementing daily post count:', error);
  }
};

export const getDailyPostStatus = async (): Promise<{ postsToday: number; remainingPosts: number }> => {
  try {
    const today = new Date().toDateString();
    const lastPostDate = await AsyncStorage.getItem(LAST_POST_DATE_KEY);
    const postsCountStr = await AsyncStorage.getItem(POSTS_COUNT_KEY);
    
    let postsToday = 0;
    
    if (lastPostDate === today) {
      postsToday = postsCountStr ? parseInt(postsCountStr, 10) : 0;
    }
    
    return {
      postsToday,
      remainingPosts: DAILY_POST_LIMIT - postsToday
    };
  } catch (error) {
    console.error('Error getting daily post status:', error);
    return {
      postsToday: 0,
      remainingPosts: DAILY_POST_LIMIT
    };
  }
};