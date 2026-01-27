import PropTypes from 'prop-types';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Card from '@mui/material/Card';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import OutlinedInput from '@mui/material/OutlinedInput';
import Popper from '@mui/material/Popper';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

// third party
import PopupState, { bindPopper, bindToggle } from 'material-ui-popup-state';

// project imports
import Transitions from 'ui-component/extended/Transitions';
import { getAllProjects } from 'services/storage';

// assets
import { IconSearch, IconX } from '@tabler/icons-react';

function HeaderAvatar({ children, ref, ...others }) {
  const theme = useTheme();

  return (
    <Avatar
      ref={ref}
      variant="rounded"
      sx={{
        ...theme.typography.commonAvatar,
        ...theme.typography.mediumAvatar,
        color: theme.vars.palette.secondary.dark,
        background: theme.vars.palette.secondary.light,
        '&:hover': {
          color: theme.vars.palette.secondary.light,
          background: theme.vars.palette.secondary.dark
        }
      }}
      {...others}
    >
      {children}
    </Avatar>
  );
}

// ==============================|| SEARCH INPUT - MOBILE||============================== //

function MobileSearch({ value, setValue, popupState }) {
  const theme = useTheme();

  return (
    <OutlinedInput
      id="input-search-header"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder="Search"
      startAdornment={
        <InputAdornment position="start">
          <IconSearch stroke={1.5} size="16px" />
        </InputAdornment>
      }
      endAdornment={
        <InputAdornment position="end">
          <Box sx={{ ml: 2 }}>
            <Avatar
              variant="rounded"
              sx={{
                ...theme.typography.commonAvatar,
                ...theme.typography.mediumAvatar,
                bgcolor: 'orange.light',
                color: 'orange.dark',
                '&:hover': { bgcolor: 'orange.dark', color: 'orange.light' }
              }}
              {...bindToggle(popupState)}
            >
              <IconX stroke={1.5} size="20px" />
            </Avatar>
          </Box>
        </InputAdornment>
      }
      aria-describedby="search-helper-text"
      slotProps={{ input: { 'aria-label': 'weight', sx: { bgcolor: 'transparent', pl: 0.5 } } }}
      sx={{ width: '100%', ml: 0.5, px: 2, bgcolor: 'background.paper' }}
    />
  );
}

function ProjectsResults({ items, onSelect, onShowAll, emptyState, dense }) {
  if (!items.length) {
    return (
      <Box sx={{ px: 2, py: 1.5 }}>
        <Typography variant="body2" color="text.secondary">
          {emptyState}
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <List dense={dense} disablePadding>
        {items.map((p) => (
          <ListItemButton key={p.id} onClick={() => onSelect(p)} sx={{ px: 2 }}>
            <ListItemText
              primary={
                <Typography variant="subtitle2" noWrap sx={{ color: 'text.primary' }}>
                  {p.workName || 'Untitled Project'}
                </Typography>
              }
              secondary={
                <Typography variant="caption" noWrap sx={{ color: 'text.primary', opacity: 0.8 }}>
                  {[p.jobAllocationNumber, p.clientName, p.city, p.state, p.currentStatus].filter(Boolean).join(' • ')}
                </Typography>
              }
            />
          </ListItemButton>
        ))}
      </List>
      <Divider />
      <ListItemButton onClick={onShowAll} sx={{ px: 2 }}>
        <ListItemText
          primary={
            <Typography variant="body2" fontWeight={600}>
              Show all projects
            </Typography>
          }
        />
      </ListItemButton>
    </>
  );
}

// ==============================|| SEARCH INPUT ||============================== //

export default function SearchSection() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [projects, setProjects] = useState([]);
  const [isFocused, setIsFocused] = useState(false);
  const desktopAnchorRef = useRef(null);

  useEffect(() => {
    try {
      setProjects(getAllProjects());
    } catch (e) {
      console.error('Failed to load projects for search:', e);
    }
  }, []);

  // Refresh results when typing (projects can change via forms/imports)
  useEffect(() => {
    const q = value.trim();
    if (!q) return;
    try {
      setProjects(getAllProjects());
    } catch (e) {
      console.error('Failed to refresh projects for search:', e);
    }
  }, [value]);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];

    const scored = projects
      .map((p) => {
        const fields = [
          p.jobAllocationNumber,
          p.clientName,
          p.workName,
          p.city,
          p.state,
          p.currentStatus,
          p.contractValue != null ? String(p.contractValue) : '',
          p.workStartDate ? String(p.workStartDate) : ''
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        const idx = fields.indexOf(q);
        return idx === -1 ? null : { p, idx };
      })
      .filter(Boolean)
      .sort((a, b) => a.idx - b.idx)
      .slice(0, 8)
      .map((x) => x.p);

    return scored;
  }, [projects, value]);

  const handleSelectProject = (p, popupState) => {
    setValue('');
    setIsFocused(false);
    if (popupState?.close) popupState.close();
    navigate(`/projects/${p.id}`);
  };

  const handleShowAllProjects = (popupState) => {
    setIsFocused(false);
    if (popupState?.close) popupState.close();
    navigate('/projects');
  };

  const desktopOpen = isFocused && value.trim().length > 0;

  return (
    <>
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <PopupState variant="popper" popupId="demo-popup-popper">
          {(popupState) => (
            <>
              <Box sx={{ ml: 2 }}>
                <HeaderAvatar {...bindToggle(popupState)}>
                  <IconSearch stroke={1.5} size="19.2px" />
                </HeaderAvatar>
              </Box>
              <Popper
                {...bindPopper(popupState)}
                transition
                sx={{ zIndex: 1100, width: '99%', top: '-55px !important', px: { xs: 1.25, sm: 1.5 } }}
              >
                {({ TransitionProps }) => (
                  <>
                    <Transitions type="zoom" {...TransitionProps} sx={{ transformOrigin: 'center left' }}>
                      <Card sx={{ bgcolor: 'background.default', border: 0, boxShadow: 'none' }}>
                        <Box sx={{ p: 2 }}>
                          <Grid container sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                            <Grid size="grow">
                              <MobileSearch value={value} setValue={setValue} popupState={popupState} />
                            </Grid>
                          </Grid>
                        </Box>
                        <Card sx={{ mx: 2, mb: 2 }}>
                          <ProjectsResults
                            items={matches}
                            dense
                            emptyState={value.trim() ? 'No matching projects.' : 'Type to search projects.'}
                            onSelect={(p) => handleSelectProject(p, popupState)}
                            onShowAll={() => handleShowAllProjects(popupState)}
                          />
                        </Card>
                      </Card>
                    </Transitions>
                  </>
                )}
              </Popper>
            </>
          )}
        </PopupState>
      </Box>
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <ClickAwayListener onClickAway={() => setIsFocused(false)}>
          <Box>
            <OutlinedInput
              id="input-search-header"
              ref={desktopAnchorRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onFocus={() => setIsFocused(true)}
              placeholder="Search projects…"
              startAdornment={
                <InputAdornment position="start">
                  <IconSearch stroke={1.5} size="16px" />
                </InputAdornment>
              }
              aria-describedby="search-helper-text"
              slotProps={{ input: { 'aria-label': 'project-search', sx: { bgcolor: 'transparent', pl: 0.5 } } }}
              sx={{ width: { md: 250, lg: 434 }, ml: 2, px: 2 }}
            />

            <Popper
              open={desktopOpen}
              anchorEl={desktopAnchorRef.current}
              placement="bottom-start"
              sx={{ zIndex: 1300, width: { md: 250, lg: 434 } }}
            >
              <Card sx={{ mt: 1, overflow: 'hidden' }}>
                <ProjectsResults
                  items={matches}
                  dense={false}
                  emptyState={value.trim() ? 'No matching projects.' : 'Type to search projects.'}
                  onSelect={(p) => handleSelectProject(p)}
                  onShowAll={() => handleShowAllProjects()}
                />
              </Card>
            </Popper>
          </Box>
        </ClickAwayListener>
      </Box>
    </>
  );
}

HeaderAvatar.propTypes = { children: PropTypes.node, ref: PropTypes.any, others: PropTypes.any };

MobileSearch.propTypes = { value: PropTypes.string, setValue: PropTypes.func, popupState: PropTypes.any };

ProjectsResults.propTypes = {
  items: PropTypes.array,
  onSelect: PropTypes.func,
  onShowAll: PropTypes.func,
  emptyState: PropTypes.string,
  dense: PropTypes.bool
};
