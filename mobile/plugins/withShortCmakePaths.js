const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withShortCmakePaths(config) {
  return withAppBuildGradle(config, config => {
    if (!config.modResults.contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      config.modResults.contents += `
// Keep generated React Native C++ object paths within Windows tool limits.
android {
    defaultConfig {
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=250"
            }
        }
    }
}
`;
    }
    return config;
  });
};
