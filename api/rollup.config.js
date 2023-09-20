import nodeResolve from "@rollup/plugin-node-resolve";
import run from "@rollup/plugin-run";
import typescript from "@rollup/plugin-typescript";
import { defineConfig } from "rollup";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import externals from "rollup-plugin-node-externals";

export default defineConfig({
    input: "./src/index.ts",
    output: {
        sourcemap: true,
        dir: "dist",
    },
    external: ["socket.io"],
    plugins: [
        typescript({ outputToFilesystem: true }),
        commonjs(),
        json(),

        nodeResolve({
            preferBuiltins: false,
            exportConditions: ["node"],
            modulesOnly: true,
        }),
        run(),
    ],
});
