import { createTheme } from '@mui/material/styles';

export const CRM_DISPLAY_FONT = '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif';
export const CRM_BODY_FONT = '"Inter", system-ui, -apple-system, sans-serif';

// Tokens de superfície Google Material Design 3
export const M3 = {
  surface: '#F8FAFD',
  surfaceContainer: '#F0F4F9',
  surfaceContainerHigh: '#E9EEF6',
  primaryContainer: '#D3E3FD',
  onPrimaryContainer: '#041E49',
  googleBlue: '#0B57D0',
  outlineVariant: '#DDE3EA',
  motion: 'cubic-bezier(0.2, 0, 0, 1)',
};

export const crmTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#0B57D0', light: '#3B82F6', dark: '#0842A0', contrastText: '#fff' },
    secondary: { main: '#146C2E', light: '#1EA34A', dark: '#0F5223', contrastText: '#fff' },
    warning: { main: '#B06000' },
    error: { main: '#B3261E' },
    text: { primary: '#1F1F1F', secondary: '#444746', disabled: '#8E918F' },
    background: { default: M3.surface, paper: '#FFFFFF' },
    divider: M3.outlineVariant,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: CRM_BODY_FONT,
    h4: { fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.25, letterSpacing: '-0.025em' },
    h5: { fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: '-0.02em' },
    h6: { fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, fontSize: '1.05rem', lineHeight: 1.35, letterSpacing: '-0.015em' },
    subtitle1: { fontFamily: CRM_DISPLAY_FONT, fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1.4, letterSpacing: '-0.01em' },
    subtitle2: { fontFamily: CRM_DISPLAY_FONT, fontWeight: 600, fontSize: '0.8125rem', lineHeight: 1.4, letterSpacing: '-0.005em' },
    body1: { fontSize: '0.875rem', lineHeight: 1.5, letterSpacing: '-0.005em' },
    body2: { fontSize: '0.8125rem', lineHeight: 1.48, letterSpacing: '-0.003em' },
    caption: { fontSize: '0.75rem', lineHeight: 1.4, letterSpacing: '0.006em' },
    overline: { fontFamily: CRM_DISPLAY_FONT, fontSize: '0.6875rem', fontWeight: 700, lineHeight: 1.4, letterSpacing: '0.07em', textTransform: 'uppercase' },
    button: { fontFamily: CRM_BODY_FONT, textTransform: 'none', fontWeight: 600, fontSize: '0.825rem', letterSpacing: '0.005em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '7px 16px',
          boxShadow: 'none',
          transition: `all 180ms ${M3.motion}`,
          '&:hover': { boxShadow: '0 1px 3px rgba(0,0,0,0.12)' },
        },
        sizeSmall: { fontSize: '0.8rem', padding: '5px 12px' },
        outlined: {
          borderColor: '#C4C7C5',
          '&:hover': { backgroundColor: 'rgba(11, 87, 208, 0.06)', borderColor: '#0B57D0' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: `background-color 150ms ${M3.motion}`,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: M3.outlineVariant },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 600,
          letterSpacing: '0.005em',
          transition: `all 150ms ${M3.motion}`,
        },
        sizeSmall: { fontSize: '0.73rem' },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: '#fff',
          transition: `border-color 150ms ${M3.motion}, box-shadow 150ms ${M3.motion}`,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: '#C4C7C5' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#747775' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: M3.googleBlue, borderWidth: 2 },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontFamily: CRM_DISPLAY_FONT,
          fontSize: '0.72rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#444746',
          backgroundColor: M3.surfaceContainer,
        },
        body: {
          fontSize: '0.825rem',
          color: '#1F1F1F',
          borderBottomColor: M3.outlineVariant,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 14,
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.14)',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 10,
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12)',
          border: `1px solid ${M3.outlineVariant}`,
        },
      },
    },
    MuiInputBase: { styleOverrides: { root: { fontSize: '0.84rem' } } },
    MuiInputLabel: { styleOverrides: { root: { fontSize: '0.84rem' } } },
    MuiMenuItem: { styleOverrides: { root: { fontSize: '0.83rem', borderRadius: 8, margin: '2px 6px' } } },
  },
});

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#0B1F3A', light: '#1E3A66', dark: '#06142A', contrastText: '#fff' },
    secondary: { main: '#16A34A', contrastText: '#fff' },
    warning: { main: '#C9A24B' },
    text: { primary: '#1F2937', secondary: '#4B5563' },
    background: { default: '#F6F8FB', paper: '#fff' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter", system-ui, sans-serif',
    h1: { fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontWeight: 800, letterSpacing: '-0.02em' },
    h3: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 12, padding: '10px 22px' } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiLink: { defaultProps: { underline: 'hover' } },
    MuiCssBaseline: { styleOverrides: { 'a:not([class])': { color: '#16A34A' } } },
  },
});
