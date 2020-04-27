module.exports = {
    "env": {
        "browser": false,
        "es6": true,
        "node": true
    },
    "extends": [
        "airbnb-base"
    ],
    "globals": {
        "Atomics": "readonly",
        "SharedArrayBuffer": "readonly"
    },
    "parser": "@typescript-eslint/parser",
    "parserOptions": {
        "ecmaVersion": 2018,
        "sourceType": "module"
    },
    "plugins": [
        "@typescript-eslint"
    ],
    "rules": {
        "quotes": [ 1, "double" ],
        "comma-dangle": "off",
        "no-restricted-syntax": "off",
        "guard-for-in": "off",
        "import/extensions": "off",
        "import/order": "off",
        "indent": [1, 4],
        "no-useless-constructor": "off",
        "no-underscore-dangle": "off"
    }
};