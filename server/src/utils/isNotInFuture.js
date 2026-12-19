// Date inputs send a calendar date ("2026-12-20"), which parses as midnight UTC. For a user ahead
// of UTC (e.g. India, UTC+5:30) "today" can still be in the future by UTC, so allow up to the
// largest timezone offset (UTC+14) before calling a date "in the future".
const MAX_TIMEZONE_AHEAD_MS = 14 * 60 * 60 * 1000;

function isNotInFuture(date, now = Date.now()) {
  return date.getTime() <= now + MAX_TIMEZONE_AHEAD_MS;
}

module.exports = { isNotInFuture, MAX_TIMEZONE_AHEAD_MS };
