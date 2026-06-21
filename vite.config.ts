import path from "path"
import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { nodePolyfills } from "vite-plugin-node-polyfills"

export default defineConfig({
    plugins: [
        react(),
        nodePolyfills({
            include: ['buffer', 'stream', 'util', 'process', 'events', 'crypto', 'path', 'string_decoder'],
            globals: {
                Buffer: true,
                global: true,
                process: true,
            },
            protocolImports: true,
        }),
    ],
    define: {
        'global': 'window',
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
            "sodium-native": "sodium-javascript",
            "@mem-cash/validation": fileURLToPath(
                new URL("./src/lib/mem-cash-validation-stub.ts", import.meta.url)
            ),
        },
    },
})
