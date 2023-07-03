import typescript from "@rollup/plugin-typescript";
import run from "@rollup/plugin-run";
import json from "@rollup/plugin-json";

/**
 * @type {import('rollup').RollupOptions}
 */
const config = {
    input: "src/index.ts",
    output: {
        sourcemap: true,
        dir: "dist",
        format: "es",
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
        run({ killSignal: "SIGKILL" }),
    ],
    // preserveEntrySignatures: false,
};

export default config;
