import { supabase } from '../services/supabaseClient.js';

async function checkBucket() {
  const { data, error } = await supabase.storage.listBuckets();
  if (error) {
    console.error('Error listing buckets:', error);
    return;
  }
  console.log('Buckets:', data);
  const exists = data.find(b => b.name === 'interview-recordings');
  if (exists) {
    console.log('Bucket "interview-recordings" exists.');
  } else {
    console.log('Bucket "interview-recordings" DOES NOT exist.');
  }
}

checkBucket();
