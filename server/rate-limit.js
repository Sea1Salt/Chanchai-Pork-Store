const buckets = new Map();

export function assertRateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    cleanupBuckets(now);
    return;
  }

  current.count += 1;
  if (current.count > limit) {
    const error = new Error("Too many requests. Please try again later.");
    error.code = "RATE_LIMITED";
    error.statusCode = 429;
    throw error;
  }
}

function cleanupBuckets(now) {
  if (buckets.size < 500) return;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
