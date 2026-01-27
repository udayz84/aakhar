// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';

// project imports

// ==============================|| LOGO ||============================== //

export default function Logo() {
  const theme = useTheme();
  // Vite serves public assets under `base` (e.g. `/free/`), but `base` may be configured without a trailing slash.
  // Normalize to exactly one trailing slash so the image URL is always valid.
  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const logoSrc = `${baseUrl}aakarlogo.jpeg`;

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
        lineHeight: 1
      }}
    >
      <Box
        component="img"
        src={logoSrc}
        alt="AAKAR"
        sx={{
          display: 'block',
          height: 34,
          width: 34,
          objectFit: 'contain'
        }}
      />
      <Box
        component="span"
        sx={{
          fontWeight: 800,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          fontSize: 18,
          color: theme.vars.palette.text.primary
        }}
      >
        AAKAR
      </Box>
    </Box>
  );
}
