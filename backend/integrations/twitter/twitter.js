const { config } = require('../../config/env');

async function postTweet({ text, mediaUrls }) {
  return { id: 'tw_tweet_123', text, created_at: new Date().toISOString() };
}

async function getUserTimeline(userId) {
  return { tweets: [] };
}

async function searchTweets({ query, maxResults }) {
  return { statuses: [] };
}

async function deleteTweet(tweetId) {
  return { deleted: true, tweetId };
}

module.exports = { postTweet, getUserTimeline, searchTweets, deleteTweet };
