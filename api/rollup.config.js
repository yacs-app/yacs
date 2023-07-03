import typescript from "@rollup/plugin-typescript";
import run from "@rollup/plugin-run";
import json from "@rollup/plugin-json";
import externals from "rollup-plugin-node-externals";
import commonjs from "@rollup/plugin-commonjs";

const isProduction = process.env.NODE_ENV === "production";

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
        externals({
            include: ["protobufjs"],
        }),
        typescript({
            outputToFilesystem: false,
        }),
        json(),
        commonjs(),
        !isProduction && run({ killSignal: "SIGKILL", allowRestarts: true }),
    ],
    // preserveEntrySignatures: false,
};

export default config;
