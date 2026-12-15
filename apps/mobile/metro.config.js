const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];
config.resolver.extraNodeModules = {
  "@ipuc/shared": path.resolve(workspaceRoot, "packages/shared"),
};
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "@ipuc/shared/constants") {
    return {
      filePath: path.resolve(workspaceRoot, "packages/shared/src/constants.ts"),
      type: "sourceFile",
    };
  }
  if (moduleName === "@ipuc/shared") {
    return {
      filePath: path.resolve(workspaceRoot, "packages/shared/src/constants.ts"),
      type: "sourceFile",
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
