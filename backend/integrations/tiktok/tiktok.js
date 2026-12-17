const { config } = require('../../config/env');

async function createVideoPost({ videoUrl, caption, musicId }) {
  return { id: 'tt_post_123', status: 'posted', video_url: videoUrl };
}

async function getUserInfo(userId) {
  return { id: userId, username: '', followers: 0 };
}

async function getAnalytics(videoId) {
  return { views: 0, likes: 0, comments: 0, shares: 0 };
}

module.exports = { createVideoPost, getUserInfo, getAnalytics };
