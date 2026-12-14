// ESLint 9 的扁平配置（flat config，ESLint 9 起为默认配置格式）
// - v9 已弃用 .eslintrc.* 与 .eslintignore，v10 将彻底移除，因此统一使用本文件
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
            // 与 tsconfig.json 的 target: ES2022 保持一致
            ecmaVersion: 2022,
            sourceType: 'module',
            parserOptions: {
                // 只需要语法解析，不需要类型信息（打开 project 会显著变慢）
                ecmaVersion: 2022,
                sourceType: 'module',
            },
            // 等价于旧配置里的 env: browser / commonjs / node，加上 ES2022 全局对象
            globals: {
                ...globals.browser,
                ...globals.node,
                ...globals.commonjs,
                ...globals.es2022,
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

            // 禁止显式 any：优先用 unknown / 具体类型 / Record<string, unknown>
            // 若确实需要（例如实现泛型转发），必须在该行写 eslint-disable-next-line 并说明原因
            '@typescript-eslint/no-explicit-any': 'error',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
        },
    },
];
