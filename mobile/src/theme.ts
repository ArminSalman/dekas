export const themes = {
  light: {
    background: '#F7F5F1', surface: '#FFFFFF', text: '#282522', muted: '#77716A', border: '#E7E1D9',
    primary: '#C84A18', primaryText: '#FFFFFF', tint: '#FFF0E6', success: '#20704E', warning: '#935618',
  },
  dark: {
    background: '#242424', surface: '#303030', text: '#FAF7F1', muted: '#B7B1A8', border: '#47433F',
    primary: '#FF9259', primaryText: '#292320', tint: '#47352B', success: '#87D4AE', warning: '#FFD08C',
  },
};
export type Colors = typeof themes.light;
