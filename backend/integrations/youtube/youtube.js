const { config } = require('../../config/env');

async function uploadVideo({ file, title, description, privacyStatus }) {
  return { id: 'yt_video_123', title, status: 'processing' };
}

async function getVideoAnalytics(videoId) {
  return { views: 0, likes: 0, comments: 0, shares: 0 };
}

async function getChannelInfo(channelId) {
  return { id: channelId, title: '', subscribers: 0, views: 0 };
}

module.exports = { uploadVideo, getVideoAnalytics, getChannelInfo };
