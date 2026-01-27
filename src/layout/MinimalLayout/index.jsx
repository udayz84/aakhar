import { Link as RouterLink, Outlet } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';

// project imports
import { DASHBOARD_PATH } from 'config';
import Logo from 'ui-component/Logo';

// ==============================|| MINIMAL LAYOUT ||============================== //

export default function MinimalLayout() {
  return (
    <>
      {/* Top-left logo for auth pages */}
      <Box
        sx={{
          position: 'fixed',
          top: 16,
          left: 16,
          zIndex: (theme) => theme.zIndex.appBar + 1
        }}
      >
        <Link component={RouterLink} to={DASHBOARD_PATH} aria-label="theme-logo" underline="none" color="inherit">
          <Logo />
        </Link>
      </Box>
      <Outlet />
    </>
  );
}
