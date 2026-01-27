import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// Material UI
import {
  Menu,
  MenuItem,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  TextField,
  Typography,
  Stack
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SearchIcon from '@mui/icons-material/Search';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import TableChartIcon from '@mui/icons-material/TableChart';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import { getAllProjects, deleteProject } from 'services/storage';
import { formatDate } from 'utils/dateUtils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ==============================|| PROJECTS LIST ||============================== //

export default function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [exportAnchorEl, setExportAnchorEl] = useState(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = () => {
    setLoading(true);
    try {
      const data = getAllProjects();
      setProjects(data);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        deleteProject(id);
        loadProjects();
      } catch (error) {
        console.error('Error deleting project:', error);
        alert('Failed to delete project');
      }
    }
  };

  // Get unique statuses for filter
  const statuses = useMemo(() => {
    const uniqueStatuses = [...new Set(projects.map(p => p.currentStatus).filter(Boolean))];
    return uniqueStatuses;
  }, [projects]);

  // Filter projects
  const filteredProjects = useMemo(() => {
    let filtered = projects;

    // Filter by status
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(p => p.currentStatus === selectedStatus);
    }

    // Filter by search text
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(
        p =>
          p.jobAllocationNumber?.toLowerCase().includes(searchLower) ||
          p.clientName?.toLowerCase().includes(searchLower) ||
          p.workName?.toLowerCase().includes(searchLower) ||
          p.city?.toLowerCase().includes(searchLower) ||
          p.state?.toLowerCase().includes(searchLower) ||
          p.currentStatus?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [projects, searchText, selectedStatus]);

  const exportColumns = useMemo(
    () => [
      { key: 'jobAllocationNumber', header: 'JAN', get: (p) => p.jobAllocationNumber || '' },
      { key: 'currentStatus', header: 'Status', get: (p) => p.currentStatus || '' },
      { key: 'clientName', header: 'Client', get: (p) => p.clientName || '' },
      { key: 'workName', header: 'Work Name', get: (p) => p.workName || '' },
      { key: 'city', header: 'City', get: (p) => p.city || '' },
      { key: 'state', header: 'State', get: (p) => p.state || '' },
      { key: 'contractValue', header: 'Contract Value', get: (p) => (p.contractValue ?? '') },
      { key: 'workStartDate', header: 'Start Date', get: (p) => formatDate(p.workStartDate) || '' }
    ],
    []
  );

  const handleExportMenuOpen = (event) => setExportAnchorEl(event.currentTarget);
  const handleExportMenuClose = () => setExportAnchorEl(null);
  const exportMenuOpen = Boolean(exportAnchorEl);

  const exportFileBase = useMemo(() => {
    const date = new Date().toISOString().slice(0, 10);
    return `projects_${date}`;
  }, []);

  const handleExportCsv = () => {
    handleExportMenuClose();
    if (!filteredProjects.length) {
      alert('No projects to export.');
      return;
    }

    const headerLine = exportColumns.map((c) => toCsvCell(c.header)).join(',');
    const dataLines = filteredProjects.map((p) =>
      exportColumns.map((c) => toCsvCell(c.get(p))).join(',')
    );
    const csv = [headerLine, ...dataLines].join('\r\n');
    downloadTextFile(`${exportFileBase}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleExportPdf = () => {
    handleExportMenuClose();
    if (!filteredProjects.length) {
      alert('No projects to export.');
      return;
    }

    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.setFontSize(14);
    doc.text('Projects', 40, 40);

    const head = [exportColumns.map((c) => c.header)];
    const body = filteredProjects.map((p) => exportColumns.map((c) => String(c.get(p) ?? '')));

    autoTable(doc, {
      head,
      body,
      startY: 60,
      styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
      headStyles: { fillColor: [33, 150, 243] },
      margin: { left: 40, right: 40 }
    });

    doc.save(`${exportFileBase}.pdf`);
  };

  const columns = [
    {
      field: 'jobAllocationNumber',
      headerName: 'JAN',
      width: 120,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="bold">
          {params.value || 'N/A'}
        </Typography>
      )
    },
    {
      field: 'currentStatus',
      headerName: 'Status',
      width: 200,
      renderCell: (params) => {
        const status = params.value || 'Unknown';
        const color = getStatusColor(status);
        return <Chip label={status} size="small" color={color} />;
      }
    },
    {
      field: 'clientName',
      headerName: 'Client',
      width: 150
    },
    {
      field: 'workName',
      headerName: 'Work Name',
      width: 300,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {params.value || 'N/A'}
        </Typography>
      )
    },
    {
      field: 'city',
      headerName: 'City',
      width: 120
    },
    {
      field: 'state',
      headerName: 'State',
      width: 120
    },
    {
      field: 'contractValue',
      headerName: 'Contract Value',
      width: 150,
      type: 'number',
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value ? `₹${params.value.toLocaleString('en-IN')}` : 'N/A'}
        </Typography>
      )
    },
    {
      field: 'workStartDate',
      headerName: 'Start Date',
      width: 120,
      renderCell: (params) => (
        <Typography variant="body2">{formatDate(params.value) || 'N/A'}</Typography>
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 180,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/projects/${params.row.id}`);
            }}
            title="View"
          >
            <VisibilityIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/projects/${params.row.id}/edit`);
            }}
            title="Edit"
          >
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(params.row.id);
            }}
            title="Delete"
            color="error"
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      )
    }
  ];

  return (
    <MainCard title="Projects">
      <Stack spacing={2}>
        {/* Toolbar */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search projects..."
            size="small"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
            }}
            sx={{ flexGrow: 1, minWidth: 250 }}
          />

          <TextField
            select
            size="small"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            SelectProps={{ native: true }}
            sx={{ minWidth: 200 }}
          >
            <option value="all">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </TextField>

          <Button
            variant="outlined"
            startIcon={<UploadFileIcon />}
            onClick={() => navigate('/projects/import')}
          >
            Import Excel
          </Button>

          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            endIcon={<ArrowDropDownIcon />}
            onClick={handleExportMenuOpen}
          >
            Export
          </Button>
          <Menu
            anchorEl={exportAnchorEl}
            open={exportMenuOpen}
            onClose={handleExportMenuClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          >
            <MenuItem onClick={handleExportCsv}>
              <TableChartIcon fontSize="small" style={{ marginRight: 8 }} />
              Download CSV
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleExportPdf}>
              <PictureAsPdfIcon fontSize="small" style={{ marginRight: 8 }} />
              Download PDF
            </MenuItem>
          </Menu>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/projects/new')}
          >
            Add Project
          </Button>
        </Box>

        {/* Stats */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Chip label={`Total: ${projects.length}`} color="primary" variant="outlined" />
          <Chip label={`Showing: ${filteredProjects.length}`} variant="outlined" />
        </Box>

        {/* Data Grid */}
        <Card>
          <CardContent sx={{ p: 0 }}>
            <DataGrid
              rows={filteredProjects}
              columns={columns}
              loading={loading}
              autoHeight
              onRowClick={(params) => navigate(`/projects/${params.row.id}`)}
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 25 }
                }
              }}
              getRowId={(row) => row.id}
              disableRowSelectionOnClick
              sx={{
                '& .MuiDataGrid-row': { cursor: 'pointer' },
                '& .MuiDataGrid-cell': {
                  borderBottom: '1px solid',
                  borderColor: 'divider'
                }
              }}
            />
          </CardContent>
        </Card>
      </Stack>
    </MainCard>
  );
}

function getStatusColor(status) {
  if (!status) return 'default';
  const statusLower = status.toLowerCase();
  
  if (statusLower.includes('progress') || statusLower.includes('appropriately')) {
    return 'success';
  }
  if (statusLower.includes('stop') || statusLower.includes('pending')) {
    return 'error';
  }
  if (statusLower.includes('lagging')) {
    return 'warning';
  }
  return 'default';
}

function toCsvCell(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  const escaped = s.replace(/"/g, '""');
  if (/[",\n\r]/.test(escaped)) return `"${escaped}"`;
  return escaped;
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
