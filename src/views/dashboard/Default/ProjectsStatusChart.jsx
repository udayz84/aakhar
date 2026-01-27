import { useMemo } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, Typography, Box } from '@mui/material';
import Chart from 'react-apexcharts';
import MainCard from 'ui-component/cards/MainCard';

export default function ProjectsStatusChart({ projects, isLoading }) {
  const statusData = useMemo(() => {
    if (!projects || projects.length === 0) return { labels: [], series: [] };

    const statusCount = {};
    projects.forEach((project) => {
      const status = project.currentStatus || 'Unknown';
      statusCount[status] = (statusCount[status] || 0) + 1;
    });

    const labels = Object.keys(statusCount);
    const series = Object.values(statusCount);

    return { labels, series };
  }, [projects]);

  const chartOptions = {
    chart: {
      type: 'donut',
      height: 350
    },
    labels: statusData.labels,
    legend: {
      position: 'bottom'
    },
    plotOptions: {
      pie: {
        donut: {
          size: '70%'
        }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: function (val) {
        return val.toFixed(1) + '%';
      }
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val + ' projects';
        }
      }
    }
  };

  if (isLoading) {
    return (
      <MainCard title="Projects by Status">
        <Box sx={{ p: 2 }}>Loading...</Box>
      </MainCard>
    );
  }

  return (
    <MainCard title="Projects by Status">
      <CardContent>
        {statusData.series.length > 0 ? (
          <Chart options={chartOptions} series={statusData.series} type="donut" height={350} />
        ) : (
          <Typography variant="body2" color="text.secondary" align="center">
            No projects data available
          </Typography>
        )}
      </CardContent>
    </MainCard>
  );
}

ProjectsStatusChart.propTypes = {
  projects: PropTypes.array,
  isLoading: PropTypes.bool
};
