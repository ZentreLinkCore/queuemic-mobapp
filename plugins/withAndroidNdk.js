const { withProjectBuildGradle, createRunOncePlugin } = require('@expo/config-plugins');

const withAndroidNdk = (config, ndkVersion = '28.0.12674087') => {
  return withProjectBuildGradle(config, (modConfig) => {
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
};

module.exports = createRunOncePlugin(withAndroidNdk, 'withAndroidNdk', '1.0.0');
