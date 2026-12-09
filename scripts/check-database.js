import { MongoClient } from 'mongodb';

const uri = process.env.MONGO_URI?.trim();
if (!uri || /<[^>]+>/.test(uri)) {
  console.error('Set your actual Atlas connection string in MONGO_URI in .env first. Credentials are never printed.');
  process.exitCode = 1;
} else {
  let client;
  try {
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, connectTimeoutMS: 10000, socketTimeoutMS: 10000, maxPoolSize: 1, appName: 'Algonix-connection-check' });
    await client.connect();
    await client.db(process.env.MONGO_DB || 'algonixnew').command({ ping: 1 });
    console.log('Database connection succeeded. No application records or indexes were changed.');
    console.log('Start the app to initialize its collections/indexes and verify database write permissions.');
  } catch (error) {
    // Driver messages may contain hosts or credential fragments. Print only safe guidance.
    const authenticationFailed = error.code === 18 || (error.code === 8000 && /bad auth|authentication failed|auth failed/i.test(String(error.message)));
    const message = authenticationFailed ? 'Authentication failed. Check the Atlas database username and URL-encoded password.'
      : error.name === 'MongoParseError' ? 'Invalid connection string. Copy the Atlas Drivers connection string and replace its placeholders.'
      : 'Connection failed. Check Atlas network access, cluster status, DNS/network connectivity and database credentials.';
    console.error(message); process.exitCode = 1;
  } finally { await client?.close(); }
}
