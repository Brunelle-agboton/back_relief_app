// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*', 'coverage/*'],
  },
  {
    rules: {
      // Faux positif sur les réexportations d'expo-notifications ; TypeScript
      // vérifie déjà les membres des espaces de noms importés.
      'import/namespace': 'off',
      // Sans objet en React Native : une apostrophe dans <Text> est valide.
      'react/no-unescaped-entities': 'off',
      // Dette existante, signalée sans bloquer la CI. À repasser en « error »
      // une fois les écrans concernés repris.
      'react/display-name': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    files: ['**/__tests__/**', '**/__mocks__/**', '**/*.test.*', 'setupTests.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },
]);
