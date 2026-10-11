const fs = require('fs');
const path = require('path');
const {
  withAndroidColors,
  withAndroidStyles,
  withDangerousMod,
  createRunOncePlugin,
} = require('@expo/config-plugins');

function withSplashScreenColors(config) {
  return withAndroidColors(config, (modConfig) => {
    const colors = modConfig.modResults;
    if (!colors.resources) colors.resources = {};
    if (!colors.resources.color) colors.resources.color = [];

    const splashBg = colors.resources.color.find((c) => c.$?.name === 'splashscreen_background');
    if (splashBg) {
      splashBg._ = '#0D0E15';
    } else {
      colors.resources.color.push({ $: { name: 'splashscreen_background' }, _: '#0D0E15' });
    }

    const activityBg = colors.resources.color.find((c) => c.$?.name === 'activityBackground');
    if (activityBg) {
      activityBg._ = '#0D0E15';
    } else {
      colors.resources.color.push({ $: { name: 'activityBackground' }, _: '#0D0E15' });
    }

    return modConfig;
  });
}

function withSplashScreenStyles(config) {
  return withAndroidStyles(config, (modConfig) => {
    const styles = modConfig.modResults;
    if (!styles.resources) styles.resources = {};
    if (!styles.resources.style) styles.resources.style = [];

    const splashTheme = styles.resources.style.find((s) => s.$?.name === 'Theme.App.SplashScreen');
    if (splashTheme) {
      const winBg = splashTheme.item?.find((i) => i.$?.name === 'android:windowBackground');
      if (winBg) {
        winBg._ = '@color/activityBackground';
      }
    }

    return modConfig;
  });
}

function withSplashScreenDrawables(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const resDir = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      const iconSrc = path.join(modConfig.modRequest.projectRoot, 'assets', 'icon.png');

      if (fs.existsSync(iconSrc)) {
        const densities = ['drawable-mdpi', 'drawable-hdpi', 'drawable-xhdpi', 'drawable-xxhdpi', 'drawable-xxxhdpi'];
        for (const density of densities) {
          const targetDir = path.join(resDir, density);
          if (fs.existsSync(targetDir)) {
            const targetFile = path.join(targetDir, 'splashscreen_logo.png');
            try {
              fs.copyFileSync(iconSrc, targetFile);
            } catch (e) {
              // ignore
            }
          }
        }
      }

      return modConfig;
    },
  ]);
}

function withSplashScreen(config) {
  config = withSplashScreenColors(config);
  config = withSplashScreenStyles(config);
  config = withSplashScreenDrawables(config);
  return config;
}

module.exports = createRunOncePlugin(withSplashScreen, 'withSplashScreen', '1.0.0');
