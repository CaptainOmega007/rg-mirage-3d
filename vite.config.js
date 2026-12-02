import { defineConfig } from "vite";

// Relative asset paths let the build run from any sub-path, such as a GitHub Pages project site.
// The build goes straight into docs/, which is the folder GitHub Pages serves.
export default defineConfig({ base: "./", build: { outDir: "docs" } });
