import { defineConfig } from 'tsup';

export default defineConfig({
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    sourcemap: true,
    treeshake: true,
    // 依赖与 peer 依赖不打包进产物，交给使用方的 bundler 处理
    external: ['crypto-es', '@tauri-apps/plugin-http'],
});
