import { useEffect, useMemo, useState } from 'react';

import { Box, Button, Card, CardContent, Chip, Stack, TextField, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import MainCard from 'ui-component/cards/MainCard';
import { getAllSubcontractorRows } from 'services/storage';
import { formatDate } from 'utils/dateUtils';

export default function Subcontractors() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    setLoading(true);
    try {
      setRows(getAllSubcontractorRows());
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
        r.subcontractorName?.toLowerCase().includes(s) ||
        r.gstin?.toLowerCase().includes(s) ||
        r.workOrderNo?.toLowerCase().includes(s)
    );
  }, [rows, searchText]);

  const columns = [
    { field: 'jobAllocationNumber', headerName: 'JAN', width: 110 },
    { field: 'clientName', headerName: 'Client', width: 140 },
    {
      field: 'subcontractorName',
      headerName: 'Subcontractor',
      width: 240,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    },
    { field: 'gstin', headerName: 'GSTIN', width: 170 },
    { field: 'mobile', headerName: 'Mobile', width: 140 },
    {
      field: 'woOnPercentage',
      headerName: 'WO %',
      width: 90,
      renderCell: (params) => (params.value != null ? `${params.value}%` : '—')
    },
    { field: 'workOrderNo', headerName: 'WO No.', width: 160 },
    {
      field: 'workOrderDate',
      headerName: 'WO Date',
      width: 120,
      renderCell: (params) => formatDate(params.value) || '—'
    },
    {
      field: 'workOrderUploadLink',
      headerName: 'WO Link / Note',
      width: 320,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    },
    {
      field: 'open',
      headerName: 'Open',
      width: 110,
      sortable: false,
      renderCell: (params) => {
        const url = params.row.workOrderUploadLink || '';
        const isLink = /^https?:\/\//i.test(url);
        return (
          <Button
            size="small"
            variant="outlined"
            endIcon={<OpenInNewIcon />}
            disabled={!isLink}
            onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
          >
            Open
          </Button>
        );
      }
    }
  ];

  return (
    <MainCard title="Subcontractors">
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search JAN / client / subcontractor / GSTIN..."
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

