import { startQVACProvider } from "@qvac/sdk";

async function main() {
  console.log(`▸ Starting QVAC P2P Provider Service...`);

  try {
    // 1. Start the provider node on the DHT
    // This will bind to a Hyperswarm keypair and start accepting delegated requests
    const response = await startQVACProvider();

    console.log("======================================================");
    console.log("✅ Provider service started successfully!");
    console.log("This machine is now listening on the QVAC DHT network.");
    console.log("======================================================");
    console.log("\n🔑 YOUR PROVIDER PUBLIC KEY:");
    console.log(`   ${response.publicKey}`);
    console.log("\nShare this 64-character public key with anyone who wants");
    console.log("to connect to your machine for delegated inference!");
    console.log("\nPress Ctrl+C to stop sharing your compute.");

    // Keep process alive
    process.stdin.resume();

    process.on("SIGINT", () => {
      console.log("\n▸ Stopping Provider Service...");
      process.exit(0);
    });
  } catch (error) {
    console.error("✖ Failed to start provider:", error);
    process.exit(1);
  }
}

main();
