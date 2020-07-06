module.exports = {
    env: {
        browser: true,
        node: true,
        es2020: true,
    },
    extends: [
        'plugin:react/recommended',
        'airbnb',
    ],
    parser: '@typescript-eslint/parser',
    parserOptions: {
        ecmaFeatures: {
            jsx: true,
        },
        ecmaVersion: 11,
        sourceType: 'module',
    },
    plugins: [
        'react',
        '@typescript-eslint',
    ],
    rules: {
        indent: ["error", 4],
        quotes: 0,
        "import/extensions": 0,
        "comma-dangle": 0,
        "import/order": 0,
        "react/jsx-filename-extension": [1, { extensions: [".tsx"] }],
        "no-unused-vars": 0,
        "react/jsx-indent": 0,
        "react/destructuring-assignment": 0,
        "react/jsx-indent-props": [1, 4],
        "react/state-in-constructor": 0,
        "prefer-destructuring": 0,
        "no-underscore-dangle": 0,
        "no-restricted-syntax": 0,
        "consistent-return": 0,
        "no-return-assign": 0,
        "prefer-template": 0,
        "no-param-reassign": 0,
        "no-use-before-define": 0,
        "no-await-in-loop": 0,
        "max-len": ["error", 120]
    },
    settings: {
        "import/resolver": {
            node: {
                extensions: [".js", ".ts", ".tsx"]
            }
        }
    }
};
