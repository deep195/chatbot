import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @vercel/nft's static tracer can't resolve onnxruntime-node's native
  // binary path (computed dynamically from os.platform()/os.arch() at
  // runtime — see node_modules/onnxruntime-node/script/install.js), so it
  // gets silently excluded from the deployed serverless function, causing
  // "libonnxruntime.so.1: cannot open shared object file" at runtime.
  // Explicitly including it here is Next.js's documented workaround for
  // exactly this class of native-binary tracing gap.
  outputFileTracingIncludes: {
    "/api/chat": [
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/**/*",
    ],
  },
};

export default nextConfig;
