import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['node_modules', 'android', 'dist', '.expo'] },
  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],
  {
    languageOptions: { globals: { ...globals.browser, require: 'readonly', module: 'writable' } },
    settings: { react: { version: '19' } },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules, 'react/prop-types': 'off', 'react/display-name': 'off' },
  },
];
