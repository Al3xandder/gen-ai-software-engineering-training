'use strict';

/** Parse JSON text into an array of raw ticket objects. Throws Error with a meaningful message. */
function parseJson(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error(`Malformed JSON: ${e.message}`);
  }
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.tickets)) return data.tickets;
  throw new Error('JSON must be an array of tickets or an object with a "tickets" array');
}

module.exports = { parseJson };
