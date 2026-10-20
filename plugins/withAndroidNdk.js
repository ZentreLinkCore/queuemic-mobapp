const fs = require('fs');
const path = require('path');
const os = require('os');
const { withProjectBuildGradle, withDangerousMod, createRunOncePlugin } = require('@expo/config-plugins');


const withAndroidNdk = (config, ndkVersion = '28.0.12674087') => {
  // Only apply NDK version override when developing on Windows
  if (process.platform === 'win32') {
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
  }

  // Ensure local.properties exists with valid sdk.dir during local builds (macOS & Windows)
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const localProps = path.join(modConfig.modRequest.platformProjectRoot, 'local.properties');
      if (!fs.existsSync(localProps)) {
        let sdkDir = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;

        if (!sdkDir) {
          if (process.platform === 'darwin') {
            const defaultMacSdk = path.join(os.homedir(), 'Library', 'Android', 'sdk');
            if (fs.existsSync(defaultMacSdk)) {
              sdkDir = defaultMacSdk;
            }
          } else if (process.platform === 'win32') {
            const defaultWinSdk = 'C:\\\\Users\\\\johnl\\\\AppData\\\\Local\\\\Android\\\\Sdk';
            if (fs.existsSync(defaultWinSdk)) {
              sdkDir = defaultWinSdk;
            }
          }
        }

        if (sdkDir) {
          const formattedSdkDir = sdkDir.replace(/\\/g, '\\\\');
          fs.writeFileSync(localProps, `sdk.dir=${formattedSdkDir}\n`);
        }
      }
      return modConfig;
    },
  ]);

  return config;
};

module.exports = createRunOncePlugin(withAndroidNdk, 'withAndroidNdk', '1.0.0');

