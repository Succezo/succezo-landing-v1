const { config } = require('../../config/env');

async function geocode(address) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${config.GOOGLE_MAPS_API_KEY}`;
  return fetchJson(url);
}

async function reverseGeocode(lat, lng) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${config.GOOGLE_MAPS_API_KEY}`;
  return fetchJson(url);
}

async function getDistance(origin, destination) {
  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&key=${config.GOOGLE_MAPS_API_KEY}`;
  return fetchJson(url);
}

async function fetchJson(url) {
  const response = await fetch(url);
  return response.json();
}

module.exports = { geocode, reverseGeocode, getDistance };
