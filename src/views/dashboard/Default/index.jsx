import { useEffect, useState, useMemo } from 'react';

// material-ui
import Grid from '@mui/material/Grid';

// project imports
import ProjectStatsCard from './ProjectStatsCard';
import ProjectsStatusChart from './ProjectsStatusChart';
import ProjectsByClient from './ProjectsByClient';
import { getAllProjects, getAllHrComplianceRows, getBankGuaranteesExpiringWithin } from 'services/storage';

import { gridSpacing } from 'store/constant';

// assets
import AssignmentIcon from '@mui/icons-material/Assignment';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import GppGoodIcon from '@mui/icons-material/GppGood';
import EventBusyIcon from '@mui/icons-material/EventBusy';

// ==============================|| DEFAULT DASHBOARD ||============================== //

export default function Dashboard() {
  const [isLoading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = () => {
    try {
      const data = getAllProjects();
      setProjects(data);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const stats = useMemo(() => {
    const totalProjects = projects.length;
    const totalValue = projects.reduce((sum, p) => sum + (p.contractValue || 0), 0);
    const inProgress = projects.filter(
      (p) => p.currentStatus && p.currentStatus.toLowerCase().includes('progress')
    ).length;
    const completed = projects.filter(
      (p) => p.currentStatus && p.currentStatus.toLowerCase().includes('complete')
    ).length;

    const hrRows = getAllHrComplianceRows();
    const hrPending = hrRows.filter((r) => (r.pfEsicStatus || r.hrRequiredData || r.labourLicenseNo || r.policyExpiredDate)).length;

    const bgExpiring30 = getBankGuaranteesExpiringWithin(30).length;

    return {
      totalProjects,
      totalValue,
      inProgress,
      completed,
      hrPending,
      bgExpiring30
    };
  }, [projects]);

  return (
    <Grid container spacing={gridSpacing}>
      <Grid size={12}>
        <Grid container spacing={gridSpacing}>
          <Grid size={{ lg: 3, md: 6, sm: 6, xs: 12 }}>
            <ProjectStatsCard
              isLoading={isLoading}
              title="Total Projects"
              value={stats.totalProjects}
              icon={<AssignmentIcon />}
              color="primary"
            />
          </Grid>
          <Grid size={{ lg: 3, md: 6, sm: 6, xs: 12 }}>
            <ProjectStatsCard
              isLoading={isLoading}
              title="Total Contract Value"
              value={`₹${(stats.totalValue / 10000000).toFixed(2)} Cr`}
              icon={<AccountBalanceIcon />}
              color="secondary"
            />
          </Grid>
          <Grid size={{ lg: 3, md: 6, sm: 6, xs: 12 }}>
            <ProjectStatsCard
              isLoading={isLoading}
              title="In Progress"
              value={stats.inProgress}
              icon={<TrendingUpIcon />}
              color="success"
            />
          </Grid>
          <Grid size={{ lg: 3, md: 6, sm: 6, xs: 12 }}>
            <ProjectStatsCard
              isLoading={isLoading}
              title="Completed"
              value={stats.completed}
              icon={<CheckCircleIcon />}
              color="info"
            />
          </Grid>
          <Grid size={{ lg: 3, md: 6, sm: 6, xs: 12 }}>
            <ProjectStatsCard
              isLoading={isLoading}
              title="HR / Compliance Rows"
              value={stats.hrPending}
              icon={<GppGoodIcon />}
              color="warning"
            />
          </Grid>
          <Grid size={{ lg: 3, md: 6, sm: 6, xs: 12 }}>
            <ProjectStatsCard
              isLoading={isLoading}
              title="BG Expiring (≤30d)"
              value={stats.bgExpiring30}
              icon={<EventBusyIcon />}
              color="error"
            />
          </Grid>
        </Grid>
      </Grid>
      <Grid size={12}>
        <Grid container spacing={gridSpacing}>
          <Grid size={{ xs: 12, md: 8 }}>
            <ProjectsStatusChart projects={projects} isLoading={isLoading} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <ProjectsByClient projects={projects} isLoading={isLoading} />
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  );
}
