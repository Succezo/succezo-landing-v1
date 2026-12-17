const { config } = require('../../config/env');

async function createMediaContainer({ imageUrl, videoUrl, caption, instagramUserId }) {
  return { id: 'ig_media_123', status: 'pending' };
}

async function publishMedia(containerId, instagramUserId) {
  return { id: containerId, status: 'published', permalink: '' };
}

async function getAccountInfo(instagramUserId) {
  return { username: '', followers: 0, following: 0, media: 0 };
}

async function getMediaInsights(mediaId) {
  return { impressions: 0, reach: 0, likes: 0, comments: 0, saves: 0, shares: 0 };
}

async function getInsights(instagramUserId) {
  return { impressions: 0, reach: 0, followers: 0, engagement: 0 };
}

module.exports = { createMediaContainer, publishMedia, getAccountInfo, getMediaInsights, getInsights };
