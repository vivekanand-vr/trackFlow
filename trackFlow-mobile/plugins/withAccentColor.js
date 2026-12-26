// Android's own dialogs (calendar, clock) and text cursors use the theme's accent colour.
// Without one they are teal; this makes them ink, or paper in dark mode.
const { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles } = require('expo/config-plugins');

const setColor = (value) => (config) => {
  config.modResults = AndroidConfig.Colors.assignColorValue(config.modResults, { name: 'accent', value });
  return config;
};

module.exports = (config, { light, dark }) => {
  config = withAndroidColors(config, setColor(light));
  config = withAndroidColorsNight(config, setColor(dark));
  return withAndroidStyles(config, (styled) => {
    styled.modResults = AndroidConfig.Styles.assignStylesValue(styled.modResults, {
      add: true, parent: AndroidConfig.Styles.getAppThemeGroup(), name: 'colorAccent', value: '@color/accent',
    });
    return styled;
  });
};
