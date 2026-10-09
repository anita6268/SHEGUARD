// Test setup — sets environment variables for VAPID keys before any
// module is imported, so isWebPushConfigured() returns true.
process.env.VAPID_PUBLIC_KEY = 'test_vapid_public_key';
process.env.VAPID_PRIVATE_KEY = 'test_vapid_private_key';
process.env.VAPID_SUBJECT = 'mailto:test@sheguard.app';
