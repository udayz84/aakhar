import { useEffect, useMemo, useState } from 'react';

import { Box, Button, Card, CardContent, Chip, Stack, TextField, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import MainCard from 'ui-component/cards/MainCard';
import { getAllDocumentsRows } from 'services/storage';

export default function Documents() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    try {
      setRows(getAllDocumentsRows());
    } finally {
      setLoading(false);
    }
  }, []);

  const types = useMemo(() => {
    const set = new Set(rows.map((r) => r.type).filter(Boolean));
    return Array.from(set);
  }, [rows]);

  const filtered = useMemo(() => {
    let out = rows;
    if (typeFilter !== 'all') out = out.filter((r) => r.type === typeFilter);
    if (!searchText) return out;
    const s = searchText.toLowerCase();
    return out.filter(
      (r) =>
        r.jobAllocationNumber?.toLowerCase().includes(s) ||
        r.clientName?.toLowerCase().includes(s) ||
        r.type?.toLowerCase().includes(s) ||
        r.label?.toLowerCase().includes(s) ||
        r.url?.toLowerCase().includes(s)
    );
  }, [rows, searchText, typeFilter]);

  const columns = [
    { field: 'jobAllocationNumber', headerName: 'JAN', width: 110 },
    { field: 'clientName', headerName: 'Client', width: 140 },
    {
      field: 'type',
      headerName: 'Type',
      width: 160,
      renderCell: (params) => <Chip size="small" label={params.value || 'link'} />
    },
    { field: 'label', headerName: 'Label', width: 220 },
    {
      field: 'url',
      headerName: 'URL / Note',
      width: 420,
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
        const url = params.row.url || '';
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
    <MainCard title="Documents / Links">
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search JAN / client / url..."
            size="small"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
            sx={{ flexGrow: 1, minWidth: 280 }}
          />

          <TextField
            select
            size="small"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            SelectProps={{ native: true }}
            sx={{ minWidth: 220 }}
          >
            <option value="all">All types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </TextField>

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

