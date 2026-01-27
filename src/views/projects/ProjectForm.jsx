import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';

// Material UI
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  Stack,
  Grid,
  IconButton,
  Divider,
  Alert
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import { getProjectById, addProject, updateProject, deleteProject } from 'services/storage';
import { formatDateForInput } from 'utils/dateUtils';

// ==============================|| PROJECT FORM ||============================== //

export default function ProjectForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      currentStatus: '',
      jobAllocationNumber: '',
      eicAtAakar: '',
      clientName: '',
      state: '',
      city: '',
      workName: '',
      contractValue: '',
      clientContacts: [],
      subContractors: []
    }
  });

  useEffect(() => {
    if (isEdit) {
      loadProject();
    }
  }, [id, isEdit]);

  const loadProject = () => {
    try {
      const project = getProjectById(id);
      if (project) {
        // Format dates for input fields
        const formattedProject = {
          ...project,
          poWoLoADate: formatDateForInput(project.poWoLoADate),
          workStartDate: formatDateForInput(project.workStartDate),
          completionDateAsPerLOA: formatDateForInput(project.completionDateAsPerLOA),
          latestCompletionDate: formatDateForInput(project.latestCompletionDate),
          finalCompletionDate: formatDateForInput(project.finalCompletionDate),
          bankGuaranteeExpiryDate: formatDateForInput(project.bankGuaranteeExpiryDate),
          clientContacts: project.clientContacts || [],
          subContractors: project.subContractors || []
        };
        reset(formattedProject);
      } else {
        setError('Project not found');
      }
    } catch (err) {
      setError('Failed to load project');
    }
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setError(null);

    try {
      // Convert date strings to Date objects
      const projectData = {
        ...data,
        contractValue: data.contractValue ? parseFloat(data.contractValue) : null,
        updatedContractValue: data.updatedContractValue
          ? parseFloat(data.updatedContractValue)
          : null,
        bankGuaranteeValue: data.bankGuaranteeValue
          ? parseFloat(data.bankGuaranteeValue)
          : null,
        poWoLoADate: data.poWoLoADate ? new Date(data.poWoLoADate) : null,
        workStartDate: data.workStartDate ? new Date(data.workStartDate) : null,
        completionDateAsPerLOA: data.completionDateAsPerLOA
          ? new Date(data.completionDateAsPerLOA)
          : null,
        latestCompletionDate: data.latestCompletionDate
          ? new Date(data.latestCompletionDate)
          : null,
        finalCompletionDate: data.finalCompletionDate
          ? new Date(data.finalCompletionDate)
          : null,
        bankGuaranteeExpiryDate: data.bankGuaranteeExpiryDate
          ? new Date(data.bankGuaranteeExpiryDate)
          : null
      };

      if (isEdit) {
        updateProject(id, projectData);
      } else {
        addProject(projectData);
      }

      navigate('/projects');
    } catch (err) {
      setError(err.message || 'Failed to save project');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        deleteProject(id);
        navigate('/projects');
      } catch (err) {
        setError('Failed to delete project');
      }
    }
  };

  return (
    <MainCard title={isEdit ? 'Edit Project' : 'Add New Project'}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Stack spacing={3}>
          {error && <Alert severity="error">{error}</Alert>}

          {/* Basic Information */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Basic Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="currentStatus"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="Current Status" />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="jobAllocationNumber"
                    control={control}
                    rules={{ required: 'Job Allocation Number is required' }}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Job Allocation Number (JAN)"
                        error={!!errors.jobAllocationNumber}
                        helperText={errors.jobAllocationNumber?.message}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="eicAtAakar"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="EIC at Aakar" />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="tenderRefNo"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="Tender Ref. No. / NIT & Date" />
                    )}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Client Information */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Client Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="clientName"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="Client Name" />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <Controller
                    name="state"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="State" />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <Controller
                    name="city"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="City" />
                    )}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Controller
                    name="clientBillingAddress"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Client Billing Address"
                        multiline
                        rows={3}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Controller
                    name="workName"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="Name of Work" multiline rows={2} />
                    )}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Financial Information */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Financial Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="contractValue"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Contract Value"
                        type="number"
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="gstExtraOrIncluding"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="GST Extra/Including" />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="updatedContractValue"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Updated Contract Value"
                        type="number"
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="financialYear"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth label="Financial Year" />
                    )}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Dates */}
          <Card>
            <CardContent sx={{ pb: 4 }}>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                Important Dates
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="poWoLoADate"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="PO/WO/LOA Date"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Controller
                    name="workStartDate"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Work Start Date"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="completionDateAsPerLOA"
                    control={control}
                    render={({ field}) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Completion Date (as per LOA)"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="latestCompletionDate"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Latest Completion Date"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Controller
                    name="finalCompletionDate"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label="Final Completion Date"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Actions */}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            {isEdit && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={handleDelete}
              >
                Delete
              </Button>
            )}
            <Button
              variant="outlined"
              startIcon={<CancelIcon />}
              onClick={() => navigate('/projects')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={loading}
            >
              {isEdit ? 'Update' : 'Save'} Project
            </Button>
          </Box>
        </Stack>
      </form>
    </MainCard>
  );
}
