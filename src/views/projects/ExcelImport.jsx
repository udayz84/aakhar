import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Material UI
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Alert,
  LinearProgress,
  Stack,
  Paper,
  Chip
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import { parseExcelFile, validateExcelFile } from 'services/excelParser';
import { bulkImportProjects } from 'services/storage';

// ==============================|| EXCEL IMPORT ||============================== //

export default function ExcelImport() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (selectedFile) => {
    setError(null);
    setPreview(null);
    setImportResult(null);

    // Validate file
    const validation = validateExcelFile(selectedFile);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setFile(selectedFile);

    // Parse file
    setLoading(true);
    try {
      const result = await parseExcelFile(selectedFile);
      setPreview(result);
    } catch (err) {
      setError(err.message || 'Failed to parse Excel file');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (options = {}) => {
    if (!preview) return;

    setLoading(true);
    setError(null);

    try {
      const result = bulkImportProjects(preview.bundle, options);
      setImportResult(result);
      
      // Clear preview after successful import
      setTimeout(() => {
        navigate('/projects');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to import projects');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainCard title="Import Projects from Excel">
      <Stack spacing={3}>
        {/* File Upload Area */}
        <Card>
          <CardContent>
            <Box
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              sx={{
                border: '2px dashed',
                borderColor: dragActive ? 'primary.main' : 'divider',
                borderRadius: 2,
                p: 4,
                textAlign: 'center',
                bgcolor: dragActive ? 'action.hover' : 'background.paper',
                transition: 'all 0.3s ease',
                cursor: 'pointer',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: 'action.hover'
                }
              }}
            >
              <input
                type="file"
                accept=".xlsx,.xls,.xlsm"
                onChange={handleFileInput}
                style={{ display: 'none' }}
                id="excel-file-input"
              />
              <label htmlFor="excel-file-input">
                <Stack spacing={2} alignItems="center">
                  <CloudUploadIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                  <Typography variant="h6">
                    {file ? file.name : 'Drag & drop Excel file here'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    or click to browse
                  </Typography>
                  <Button variant="outlined" component="span">
                    Select File
                  </Button>
                </Stack>
              </label>
            </Box>
          </CardContent>
        </Card>

        {/* Loading */}
        {loading && <LinearProgress />}

        {/* Error */}
        {error && (
          <Alert severity="error" icon={<ErrorIcon />}>
            {error}
          </Alert>
        )}

        {/* Preview */}
        {preview && !importResult && (
          <Card>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6">Import Preview</Typography>
                
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Chip label={`Sheet: ${preview.sheetName}`} />
                  <Chip label={`Total Rows: ${preview.totalRows}`} />
                  <Chip label={`Projects Found: ${preview.importedRows}`} color="primary" />
                  {preview.counts?.contacts != null && <Chip label={`Contacts: ${preview.counts.contacts}`} />}
                  {preview.counts?.subcontractors != null && <Chip label={`Subcontractors: ${preview.counts.subcontractors}`} />}
                  {preview.counts?.documents != null && <Chip label={`Documents/Links: ${preview.counts.documents}`} />}
                </Box>

                <Alert severity="info">
                  {preview.importedRows} projects will be imported. Existing projects with the same
                  Job Allocation Number will be skipped unless you choose to update them.
                </Alert>

                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    onClick={() => handleImport({ updateExisting: false, skipDuplicates: true })}
                    disabled={loading}
                  >
                    Import New Projects Only
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => handleImport({ updateExisting: true, skipDuplicates: false })}
                    disabled={loading}
                  >
                    Import & Update Existing
                  </Button>
                  <Button variant="text" onClick={() => setPreview(null)}>
                    Cancel
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* Import Result */}
        {importResult && (
          <Alert
            severity="success"
            icon={<CheckCircleIcon />}
            action={
              <Button color="inherit" size="small" onClick={() => navigate('/projects')}>
                View Projects
              </Button>
            }
          >
            <Typography variant="h6" gutterBottom>
              Import Completed Successfully!
            </Typography>
            <Typography variant="body2">
              Added: {importResult.added} | Updated: {importResult.updated} | Skipped:{' '}
              {importResult.skipped}
            </Typography>
            <Typography variant="body2">
              Total Projects: {importResult.total}
            </Typography>
          </Alert>
        )}

        {/* Instructions */}
        <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
          <Typography variant="h6" gutterBottom>
            Instructions
          </Typography>
          <Typography variant="body2" component="div">
            <ul>
              <li>Upload an Excel file (.xlsx, .xls, .xlsm) with project data</li>
              <li>The first row should contain headers</li>
              <li>Projects will be automatically parsed and imported</li>
              <li>Duplicate projects (same Job Allocation Number) will be skipped by default</li>
              <li>You can choose to update existing projects instead</li>
            </ul>
          </Typography>
        </Paper>
      </Stack>
    </MainCard>
  );
}
