import { useEffect, useMemo, useState } from 'react';

import { Box, Card, CardContent, Chip, Stack, TextField, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import SearchIcon from '@mui/icons-material/Search';

import MainCard from 'ui-component/cards/MainCard';
import { getAllHrComplianceRows } from 'services/storage';
import { formatDate } from 'utils/dateUtils';

export default function HrCompliance() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    setLoading(true);
    try {
      setRows(getAllHrComplianceRows());
    } finally {
      setLoading(false);
    }
  }, []);

  const filtered = useMemo(() => {
    if (!searchText) return rows;
    const s = searchText.toLowerCase();
    return rows.filter(
      (r) =>
        r.jobAllocationNumber?.toLowerCase().includes(s) ||
        r.clientName?.toLowerCase().includes(s) ||
        r.currentStatus?.toLowerCase().includes(s) ||
        r.pfEsicStatus?.toLowerCase().includes(s) ||
        r.labourLicenseNo?.toLowerCase().includes(s) ||
        r.hrRequiredData?.toLowerCase().includes(s)
    );
  }, [rows, searchText]);

  const columns = [
    { field: 'jobAllocationNumber', headerName: 'JAN', width: 110 },
    { field: 'clientName', headerName: 'Client', width: 140 },
    {
      field: 'currentStatus',
      headerName: 'Project Status',
      width: 220,
      renderCell: (params) => <Chip size="small" label={params.value || '—'} />
    },
    {
      field: 'hrRequiredData',
      headerName: 'HR Required / Notes',
      width: 320,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    },
    {
      field: 'policyExpiredDate',
      headerName: 'Policy Expiry',
      width: 140,
      renderCell: (params) => formatDate(params.value) || '—'
    },
    {
      field: 'labourLicenseNo',
      headerName: 'Labour License',
      width: 220,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    },
    {
      field: 'pfEsicStatus',
      headerName: 'PF/ESIC Status',
      width: 260,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    }
  ];

  return (
    <MainCard title="HR / Compliance">
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search JAN / client / status / PF-ESIC..."
            size="small"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
            sx={{ flexGrow: 1, minWidth: 280 }}
          />
          <Chip label={`Rows: ${filtered.length}`} variant="outlined" />
        </Box>

        <Card>
          <CardContent sx={{ p: 0 }}>
            <DataGrid
              rows={filtered}
              columns={columns}
              loading={loading}
              autoHeight
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
              getRowId={(row) => row.id}
              disableRowSelectionOnClick
            />
          </CardContent>
        </Card>
      </Stack>
    </MainCard>
  );
}

