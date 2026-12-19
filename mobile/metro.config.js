const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const sharedDir = path.resolve(__dirname, "../shared");

config.watchFolders = [sharedDir];
config.resolver = {
  ...config.resolver,
  extraNodeModules: {
    ...(config.resolver?.extraNodeModules ?? {}),
    "@shared": path.resolve(sharedDir, "src"),
  },
  nodeModulesPaths: [
    path.resolve(__dirname, "node_modules"),
    path.resolve(__dirname, "../node_modules"),
  ],
};

module.exports = config;
