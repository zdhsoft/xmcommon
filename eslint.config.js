// ESLint 9+ / 10 的扁平配置（flat config）
// - v10 已彻底移除对 .eslintrc.* 与 .eslintignore 的支持，必须使用本文件
// - 对应关系：env -> languageOptions.globals，extends -> 展开成数组元素，ignorePatterns -> ignores
const js = require('@eslint/js');
const globals = require('globals');
const tseslint = require('typescript-eslint');

/** 与旧 .eslintignore 一致的忽略范围（必须在独立的配置对象里，不能带其它字段） */
const ignores = [
    '**/node_modules/**',
    '**/dist/**',
    'test/**/*.js',
    'test/**/*.ts',
    '**/*.test.ts',
    '.eslintrc.js',
    '*.config.js',
];

module.exports = [
    { ignores },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ['**/*.ts'],
        languageOptions: {
            ecmaVersion: 2018,
            sourceType: 'module',
            parserOptions: {
                // 只需要语法解析，不需要类型信息（打开 project 会显著变慢）
                ecmaVersion: 2018,
                sourceType: 'module',
            },
            // 等价于旧配置里的 env: browser / es2021 / commonjs / node
            globals: {
                ...globals.browser,
                ...globals.node,
                ...globals.commonjs,
                ...globals.es2021,
            },
        },
        rules: {
            // 与 prettier 的缩进保持一致：case 缩进一层（prettier 的 switch 缩进风格）
            indent: ['error', 4, { SwitchCase: 1 }],
            // 本工程所有文件都是 CRLF（呼应 .gitattributes 与 .prettierrc 的 endOfLine: crlf）
            'linebreak-style': ['error', 'windows'],
            'no-constant-condition': ['error', { checkLoops: false }],
            quotes: ['error', 'single'],
            semi: ['error', 'always'],
            'max-len': ['error', { code: 160 }],

            // 以下是本工程刻意关闭的规则
            // 注意：规则名必须带 @typescript-eslint/ 前缀，否则不生效
            '@typescript-eslint/no-explicit-any': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
        },
    },
];
