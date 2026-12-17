const { config } = require('../../config/env');

async function createPin({ title, description, imageUrl, boardId }) {
  return { id: 'pi_pin_123', title, image_url: imageUrl };
}

async function createBoard({ name, description }) {
  return { id: 'pi_board_123', name };
}

async function getBoardPins(boardId) {
  return { pins: [] };
}

async function getPinAnalytics(pinId) {
  return { impressions: 0, saves: 0, clicks: 0 };
}

module.exports = { createPin, createBoard, getBoardPins, getPinAnalytics };
