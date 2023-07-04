import typescript from "@rollup/plugin-typescript";
import run from "@rollup/plugin-run";
import json from "@rollup/plugin-json";
import externals from "rollup-plugin-node-externals";
import commonjs from "@rollup/plugin-commonjs";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const isProduction = process.env.NODE_ENV === "production";
const isDevelopment = process.env.ROLLUP_WATCH === "true";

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
        externals({}),
        typescript({
            outputToFilesystem: false,
        }),
        json(),
        commonjs(),
        isDevelopment && run({ killSignal: "SIGKILL", allowRestarts: true }),
    ],
};

export default config;
