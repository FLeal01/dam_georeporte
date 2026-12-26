export const colors = {
  primary: '#1D4ED8', danger: '#B91C1C', bg: '#EEF1F4', card: '#FFFFFF',
  onPrimary: '#FFFFFF', offline: '#374151', text: '#17202A', muted: '#52606D', border: '#7B8794',
};
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 6, md: 10, lg: 12 };
export const typography = {
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  heading: { fontSize: 17, fontWeight: '700', color: colors.text },
} as const;
