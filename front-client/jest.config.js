module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/setupTests.ts'],
  // `transformIgnorePatterns` n'est pas redéfini : le préréglage de jest-expo
  // tient sa liste à jour à chaque SDK (`standard-navigation` au SDK 58…), et
  // une copie locale finit par laisser des paquets non transpilés.
  testPathIgnorePatterns: ['/node_modules/', '/build/', '/__tests__/helpers/'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transform: {
    '^.+\\.[tj]sx?$': 'babel-jest',
  },
};
