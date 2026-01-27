import { useMemo } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, Typography, Box, Chip, Stack } from '@mui/material';
import MainCard from 'ui-component/cards/MainCard';

export default function ProjectsByClient({ projects, isLoading }) {
  const clientData = useMemo(() => {
    if (!projects || projects.length === 0) return [];

    const clientCount = {};
    projects.forEach((project) => {
      const client = project.clientName || 'Unknown';
      clientCount[client] = (clientCount[client] || 0) + 1;
    });

    return Object.entries(clientCount)
      .map(([client, count]) => ({ client, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 clients
  }, [projects]);

  if (isLoading) {
    return (
      <MainCard title="Top Clients">
        <Box sx={{ p: 2 }}>Loading...</Box>
      </MainCard>
    );
  }

  return (
    <MainCard title="Top Clients">
      <CardContent>
        {clientData.length > 0 ? (
          <Stack spacing={1.5}>
            {clientData.map((item) => (
              <Box key={item.client} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.client}
                </Typography>
                <Chip label={item.count} color="primary" size="small" />
              </Box>
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary" align="center">
            No projects data available
          </Typography>
        )}
      </CardContent>
    </MainCard>
  );
}

ProjectsByClient.propTypes = {
  projects: PropTypes.array,
  isLoading: PropTypes.bool
};
