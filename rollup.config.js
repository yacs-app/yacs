// rollup.config.js
/**
 * @type {import('rollup').RollupOptions}
 */

import { nodeResolve } from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import commonjs from '@rollup/plugin-commonjs';
import json from "@rollup/plugin-json";


export default {
    input: "./api/index.ts",
    output: {
        dir: 'output',
        format: 'cjs'
    },
    external: ['sharp', 'util'],
    plugins: [typescript({ tsconfig: './api/tsconfig.json' }), nodeResolve(), commonjs(), json() ]
};