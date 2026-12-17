const { config } = require('../../config/env');

async function createPost({ message, mediaUrls, scheduledAt, pageId }) {
  return { id: 'fb_post_123', message, pageId, status: scheduledAt ? 'scheduled' : 'published' };
}

async function getPagePosts(pageId) {
  return { posts: [], pageId };
}

async function getPageInsights(pageId, { startDate, endDate }) {
  return { impressions: 0, reach: 0, engagements: 0, pageId };
}

async function getPageComments(postId) {
  return { comments: [], postId };
}

async function replyToComment(commentId, message) {
  return { replied: true, commentId };
}

module.exports = { createPost, getPagePosts, getPageInsights, getPageComments, replyToComment };
