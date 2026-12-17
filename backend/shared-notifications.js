/**
 * Shared module that holds the notification engine reference.
 * All patches that need to send notifications should import from here.
 */
let _notificationEngine = null;

function set(engine) { _notificationEngine = engine; }
function get() { return _notificationEngine; }

module.exports = { set, get };
