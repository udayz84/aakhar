import { useEffect, useMemo, useState } from 'react';

import { Box, Card, CardContent, Chip, Stack, TextField, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import SearchIcon from '@mui/icons-material/Search';

import MainCard from 'ui-component/cards/MainCard';
import { getAllBankGuaranteeRows } from 'services/storage';
import { formatDate } from 'utils/dateUtils';

function daysUntil(dateValue) {
  if (!dateValue) return null;
  const d = new Date(dateValue);
  if (Number.isNaN(d.valueOf())) return null;
  const diffMs = d.getTime() - Date.now();
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export default function BankGuarantees() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    setLoading(true);
    try {
      setRows(getAllBankGuaranteeRows());
    } finally {
      setLoading(false);
    }
  }, []);

  const enriched = useMemo(
    () =>
      rows.map((r) => ({
        ...r,
        daysRemaining: daysUntil(r.expiryDate)
      })),
    [rows]
  );

  const filtered = useMemo(() => {
    if (!searchText) return enriched;
    const s = searchText.toLowerCase();
    return enriched.filter(
      (r) =>
        r.jobAllocationNumber?.toLowerCase().includes(s) ||
        r.clientName?.toLowerCase().includes(s) ||
        r.currentStatus?.toLowerCase().includes(s) ||
        r.status?.toLowerCase().includes(s)
    );
  }, [enriched, searchText]);

  const columns = [
    { field: 'jobAllocationNumber', headerName: 'JAN', width: 110 },
    { field: 'clientName', headerName: 'Client', width: 140 },
    {
      field: 'status',
      headerName: 'BG / CPG Status',
      width: 260,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    },
    {
      field: 'value',
      headerName: 'BG Value',
      width: 140,
      renderCell: (params) => (params.value != null ? `₹${Number(params.value).toLocaleString('en-IN')}` : '—')
    },
    {
      field: 'expiryDate',
      headerName: 'Expiry',
      width: 120,
      renderCell: (params) => formatDate(params.value) || '—'
    },
    {
      field: 'daysRemaining',
      headerName: 'Days Left',
      width: 110,
      type: 'number',
      renderCell: (params) => {
        const v = params.value;
        if (v == null) return '—';
        let color = 'default';
        if (v <= 30) color = 'error';
        else if (v <= 60) color = 'warning';
        else color = 'success';
        return <Chip size="small" color={color} label={v} />;
      }
    },
    {
      field: 'claimExpiryDate',
      headerName: 'Claim Expiry',
      width: 160,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || '—'}
        </Typography>
      )
    }
  ];

  return (
    <MainCard title="Bank Guarantees">
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search JAN / client / BG status..."
            size="small"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
            sx={{ flexGrow: 1, minWidth: 280 }}
          />
          <Chip label={`Rows: ${filtered.length}`} variant="outlined" />
          <Chip
            label={`Expiring ≤30d: ${filtered.filter((r) => r.daysRemaining != null && r.daysRemaining <= 30 && r.daysRemaining >= 0).length}`}
            color="error"
            variant="outlined"
          />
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

