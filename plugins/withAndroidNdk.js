const fs = require('fs');
const path = require('path');
const { withProjectBuildGradle, withDangerousMod, createRunOncePlugin } = require('@expo/config-plugins');

const withAndroidNdk = (config, ndkVersion = '28.0.12674087') => {
  // EAS Build runs on Linux with its own pre-installed Expo NDK and Android SDK.
  // Only apply local workaround when developing on Windows.
  if (process.platform !== 'win32') {
    return config;
  }

  config = withProjectBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (!contents.includes('ext {') || !contents.includes('ndkVersion =')) {
      const extBlock = `ext {\n  ndkVersion = "${ndkVersion}"\n}\n\n`;
      if (contents.includes('apply plugin: "expo-root-project"')) {
        contents = contents.replace(
          'apply plugin: "expo-root-project"',
          `${extBlock}apply plugin: "expo-root-project"`
        );
      } else {
        contents += `\n${extBlock}`;
      }
      modConfig.modResults.contents = contents;
    }
    return modConfig;
  });

  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      if (process.platform === 'win32') {
        const localProps = path.join(modConfig.modRequest.platformProjectRoot, 'local.properties');
        if (!fs.existsSync(localProps)) {
          fs.writeFileSync(localProps, 'sdk.dir=C\\:\\\\Users\\\\johnl\\\\AppData\\\\Local\\\\Android\\\\Sdk\n');
        }
      }
      return modConfig;
    },
  ]);

  return config;
};

module.exports = createRunOncePlugin(withAndroidNdk, 'withAndroidNdk', '1.0.0');
