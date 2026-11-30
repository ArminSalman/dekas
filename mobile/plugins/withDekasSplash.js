const { withAndroidStyles, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');
module.exports = function withDekasSplash(config) {
  config = withAndroidStyles(config, config => {
    const styles = config.modResults.resources.style;
    const splash = styles.find(s => s.$.name === 'Theme.App.SplashScreen');
    if (splash) {
      splash.item = (splash.item || []).filter(i => i.$.name !== 'android:windowBackground');
      splash.item.push({ $: { name: 'android:windowBackground' }, _: '@drawable/dekas_splash_background' });
    }
    return config;
  });
  return withDangerousMod(config, ['android', async config => {
    const dir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
    await fs.mkdir(path.join(dir, 'drawable-nodpi'), { recursive: true });
    await fs.mkdir(path.join(dir, 'drawable'), { recursive: true });
    await fs.copyFile(path.join(config.modRequest.projectRoot, 'assets/splash.png'), path.join(dir, 'drawable-nodpi/dekas_splash_mark.png'));
    await fs.writeFile(path.join(dir, 'drawable/dekas_splash_background.xml'), '<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item android:drawable="@color/dekas_splash_background"/><item android:width="120dp" android:height="120dp" android:gravity="center"><bitmap android:src="@drawable/dekas_splash_mark" android:gravity="fill"/></item></layer-list>');
    await fs.writeFile(path.join(dir, 'values/dekas_splash_colors.xml'), '<resources><color name="dekas_splash_background">#F7F5F1</color></resources>');
    return config;
  }]);
};
