import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

// Material UI
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Stack,
  Link,
  Alert
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import { getProjectById } from 'services/storage';
import { formatDate } from 'utils/dateUtils';

// ==============================|| PROJECT DETAIL ||============================== //

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProject();
  }, [id]);

  const loadProject = () => {
    try {
      const data = getProjectById(id);
      if (data) {
        setProject(data);
      }
    } catch (error) {
      console.error('Error loading project:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <MainCard title="Loading...">Loading project details...</MainCard>;
  }

  if (!project) {
    return (
      <MainCard title="Project Not Found">
        <Alert severity="error">Project not found</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/projects')}>
            Back to Projects
          </Button>
          <Typography variant="h6" noWrap sx={{ minWidth: 0 }}>
            {`Project: ${project.jobAllocationNumber || 'N/A'}`}
          </Typography>
        </Stack>
      }
      secondary={
        <Button variant="contained" startIcon={<EditIcon />} onClick={() => navigate(`/projects/${id}/edit`)}>
          Edit Project
        </Button>
      }
    >
      <Stack spacing={3}>
        {/* Status Badge */}
        <Box>
          <Chip
            label={project.currentStatus || 'Unknown Status'}
            color={getStatusColor(project.currentStatus)}
            size="large"
          />
        </Box>

        {/* Basic Information */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Basic Information
            </Typography>
            <Grid container spacing={2}>
              <DetailField label="Job Allocation Number" value={project.jobAllocationNumber} />
              <DetailField label="EIC at Aakar" value={project.eicAtAakar} />
              <DetailField label="Tender Ref. No." value={project.tenderRefNo} />
              <DetailField label="Financial Year" value={project.financialYear} />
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
              <DetailField label="Client Name" value={project.clientName} />
              <DetailField label="State" value={project.state} />
              <DetailField label="City" value={project.city} />
              <DetailField
                label="Work Name"
                value={project.workName}
                fullWidth
                multiline
              />
              <DetailField
                label="Billing Address"
                value={project.clientBillingAddress}
                fullWidth
                multiline
              />
              <DetailField label="PO/WO/LOA Details" value={project.poWoLoADetails} fullWidth />
            </Grid>

            {/* Client Contacts */}
            {project.clientContacts && project.clientContacts.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Client Contacts
                </Typography>
                {project.clientContacts.map((contact, idx) => (
                  <Card key={idx} variant="outlined" sx={{ mb: 1, p: 1 }}>
                    <Typography variant="body2">
                      <strong>{contact.name}</strong> - {contact.designation}
                    </Typography>
                    <Typography variant="body2">Mobile: {contact.mobile}</Typography>
                    <Typography variant="body2">Email: {contact.email}</Typography>
                  </Card>
                ))}
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Financial Information */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Financial Information
            </Typography>
            <Grid container spacing={2}>
              <DetailField
                label="Contract Value"
                value={project.contractValue ? `₹${project.contractValue.toLocaleString('en-IN')}` : 'N/A'}
              />
              <DetailField label="GST" value={project.gstExtraOrIncluding} />
              <DetailField
                label="Updated Contract Value"
                value={
                  project.updatedContractValue
                    ? `₹${project.updatedContractValue.toLocaleString('en-IN')}`
                    : 'N/A'
                }
              />
              <DetailField label="Bank Guarantee Status" value={project.bankGuaranteeStatus} />
              <DetailField
                label="Bank Guarantee Value"
                value={
                  project.bankGuaranteeValue
                    ? `₹${project.bankGuaranteeValue.toLocaleString('en-IN')}`
                    : 'N/A'
                }
              />
            </Grid>
          </CardContent>
        </Card>

        {/* Dates */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Important Dates
            </Typography>
            <Grid container spacing={2}>
              <DetailField label="PO/WO/LOA Date" value={formatDate(project.poWoLoADate)} />
              <DetailField label="Work Start Date" value={formatDate(project.workStartDate)} />
              <DetailField
                label="Completion Date (as per LOA)"
                value={formatDate(project.completionDateAsPerLOA)}
              />
              <DetailField
                label="Latest Completion Date"
                value={formatDate(project.latestCompletionDate)}
              />
              <DetailField
                label="Final Completion Date"
                value={formatDate(project.finalCompletionDate)}
              />
              <DetailField
                label="Bank Guarantee Expiry"
                value={formatDate(project.bankGuaranteeExpiryDate)}
              />
            </Grid>
          </CardContent>
        </Card>

        {/* Documents */}
        {(project.clientWoPoUploadLink || project.clientContractAgreementLink) && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Documents
              </Typography>
              <Stack spacing={1}>
                {project.clientWoPoUploadLink && (
                  <Link href={project.clientWoPoUploadLink} target="_blank" rel="noopener">
                    Client WO/PO Upload
                  </Link>
                )}
                {project.clientContractAgreementLink && (
                  <Link
                    href={project.clientContractAgreementLink}
                    target="_blank"
                    rel="noopener"
                  >
                    Client Contract Agreement
                  </Link>
                )}
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* Sub-Contractors */}
        {project.subContractors && project.subContractors.length > 0 && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Sub-Contractors
              </Typography>
              <Stack spacing={2}>
                {project.subContractors.map((sub, idx) => (
                  <Card key={idx} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      {sub.name}
                    </Typography>
                    <Grid container spacing={1} sx={{ mt: 1 }}>
                      <DetailField label="Proprietor" value={sub.proprietor} />
                      <DetailField label="Mobile" value={sub.mobile} />
                      <DetailField label="Email" value={sub.email} />
                      <DetailField label="GSTIN" value={sub.gstin} />
                      <DetailField
                        label="WO %"
                        value={sub.woOnPercentage ? `${sub.woOnPercentage}%` : 'N/A'}
                      />
                      <DetailField label="Work Order No." value={sub.workOrderNo} />
                      <DetailField
                        label="Work Order Date"
                        value={formatDate(sub.workOrderDate)}
                      />
                      {sub.workOrderUploadLink && (
                        <Grid item xs={12}>
                          <Link href={sub.workOrderUploadLink} target="_blank" rel="noopener">
                            Work Order Document
                          </Link>
                        </Grid>
                      )}
                    </Grid>
                  </Card>
                ))}
              </Stack>
            </CardContent>
          </Card>
        )}
      </Stack>
    </MainCard>
  );
}

function DetailField({ label, value, fullWidth = false, multiline = false }) {
  if (!value || value === 'N/A' || value === '') return null;

  return (
    <Grid item xs={12} md={fullWidth ? 12 : 6}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1" sx={{ whiteSpace: multiline ? 'pre-wrap' : 'normal' }}>
        {value}
      </Typography>
    </Grid>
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
