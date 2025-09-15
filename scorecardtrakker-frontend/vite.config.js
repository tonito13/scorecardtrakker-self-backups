// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'

// // https://vite.dev/config/
// export default defineConfig({
//   plugins: [react()],
// })
// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     host: "0.0.0.0", // Allows external access (needed for Docker)
//     watch: {
//       usePolling: true, // Enables file watching inside Docker
//     },
//     proxy: {
//       '/api': {
//         target: 'http://localhost:96',
//         changeOrigin: true,
//         rewrite: (path) => path.replace(/^\/api/, '')
//       }
//     }
//   },
//   allowedHosts: [
//     "ec2-18-136-247-57.ap-southeast-1.compute.amazonaws.com"
//   ]
// });
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0", // Allows external access (needed for Docker)
    port: 5001,
    watch: {
      usePolling: true, // Enables file watching inside Docker
      interval: 100, // Polling interval in milliseconds
    },
    hmr: {
      overlay: true, // Show HMR overlay for errors
    },
    proxy: {
      '/api': {
        target: 'http://scorecardtrakker_backend:80',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    },
    allowedHosts: [
        "scorecardtrakker.conzuma.com",
        "18.136.247.57",
        "ec2-18-136-247-57.ap-southeast-1.compute.amazonaws.com"
      ]
  }
});
