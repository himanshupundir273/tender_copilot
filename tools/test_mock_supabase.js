const { createMockSupabaseClient } = require('./mock-supabase-cjs.js');

(async () => {
  const client = createMockSupabaseClient();
  
  // Test 1: Insert and query
  console.log("Test 1: Insert data");
  const { data: inserted, error: insertError } = await client.from("test_table").insert([{ name: "Test1", value: 123 }]).select().single();
  console.log("Inserted:", inserted);
  
  // Test 2: Query with select/eq/single
  console.log("\nTest 2: Query with select/eq/single");
  const { data: queried, error: queryError } = await client.from("test_table").select("*").eq("name", "Test1").single();
  console.log("Queried:", queried);
  
  console.log("\nDone!");
  process.exit(0);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
