import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const site = String(env.VITE_SITE_URL || "")
    .trim()
    .replace(/\/$/, "");

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "html-social-meta",
        transformIndexHtml(html) {
          const ogImage = site ? `${site}/og-cover.svg` : "/og-cover.svg";
          let out = html.replace(/%OG_IMAGE%/g, ogImage);
          const canonical = site ? `${site}/` : "/";
          out = out.replace(/%CANONICAL%/g, canonical);
          return out;
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          // Vendor code changes far less often than app code: separate chunks stay cached
          // across deploys and keep each file under the 500 kB warning. `$initial` limits the
          // groups to startup code, so lazily imported parts (Analytics) stay in their own chunk.
          codeSplitting: {
            groups: [
              {
                name: "firestore",
                test: /node_modules[\\/]@firebase[\\/](firestore|webchannel-wrapper)[\\/]/,
                tags: ["$initial"],
                priority: 3,
              },
              {
                name: "firebase",
                test: /node_modules[\\/](@firebase|firebase|idb|tslib)[\\/]/,
                tags: ["$initial"],
                priority: 2,
              },
              {
                name: "react",
                test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)[\\/]/,
                tags: ["$initial"],
                priority: 1,
              },
            ],
          },
        },
      },
    },
  };
});
