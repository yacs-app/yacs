import typescript from "@rollup/plugin-typescript";
import run from "@rollup/plugin-run";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";

/**
 * @type {import('rollup').RollupOptions}
 */
const config = {
    input: "src/index.ts",
    output: {
        sourcemap: true,
        dir: "dist",
        format: "commonjs",
    },
    plugins: [
        typescript({
            outputToFilesystem: false,
        }),
        nodeResolve({
            preferBuiltins: false,
            modulesOnly: true,
            preserveSymlinks: true,
        }),
        commonjs(),
        json(),
        run({ killSignal: "SIGILL" }),
    ],
    // preserveEntrySignatures: false,
};

export default config;
