import { excelSerialToDate } from '../utils/dateUtils';
import { parseNumber, parsePercentage, cleanString, splitMultipleValues } from '../utils/excelUtils';

/**
 * Column mapping from Excel to app fields
 */
const COLUMN_MAPPING = {
  '__EMPTY': 'currentStatus',
  '__EMPTY_1': 'tenderRefNo',
  '__EMPTY_2': 'emdTenderFee',
  '__EMPTY_3': 'emdPaymentStatus',
  '__EMPTY_4': 'policyExpiredDate',
  '__EMPTY_5': 'labourLicenseNo',
  '__EMPTY_6': 'pfEsicStatus',
  '__EMPTY_7': 'jobAllocationNumber',
  '__EMPTY_8': 'eicAtAakar',
  '__EMPTY_9': 'clientName',
  '__EMPTY_10': 'state',
  '__EMPTY_11': 'city',
  '__EMPTY_12': 'workName',
  '__EMPTY_13': 'poWoLoADetails',
  '__EMPTY_14': 'financialYear',
  '__EMPTY_15': 'poWoLoADate',
  '__EMPTY_16': 'workStartDate',
  '__EMPTY_17': 'completionDateAsPerLOA',
  '__EMPTY_18': 'latestCompletionDate',
  '__EMPTY_19': 'finalCompletionDate',
  '__EMPTY_20': 'clientBillingAddress',
  '__EMPTY_21': 'clientContactsNames',
  '__EMPTY_22': 'clientContactsDesignations',
  '__EMPTY_23': 'clientContactsMobiles',
  '__EMPTY_24': 'clientContactsEmails',
  '__EMPTY_25': 'clientEmailCC',
  '__EMPTY_26': 'contractValue',
  '__EMPTY_27': 'gstExtraOrIncluding',
  '__EMPTY_28': 'updatedContractValue',
  '__EMPTY_29': 'bankGuaranteeStatus',
  '__EMPTY_30': 'bankGuaranteeValue',
  '__EMPTY_31': 'bankGuaranteeExpiryDate',
  '__EMPTY_32': 'bankGuaranteeExpiryDateClaim',
  '__EMPTY_33': 'clientWoPoUploadLink',
  '__EMPTY_34': 'clientContractAgreementLink',
  '__EMPTY_35': 'subContractorsNames',
  '__EMPTY_36': 'subContractorsProprietors',
  '__EMPTY_37': 'subContractorsMobiles',
  '__EMPTY_38': 'subContractorsEmails',
  '__EMPTY_39': 'subContractorsGstins',
  '__EMPTY_40': 'subContractorsWoPercentages',
  '__EMPTY_41': 'subContractorsWorkOrderNos',
  '__EMPTY_42': 'subContractorsWorkOrderDates',
  '__EMPTY_43': 'subContractorsWorkOrderLinks',
};

/**
 * Transform Excel row data to app format
 */
export function transformExcelRow(row, index) {
  // Skip header row
  if (index === 0 || !row['__EMPTY_7']) {
    return null;
  }
  
  const project = {};
  
  // Map basic fields
  for (const [excelCol, appField] of Object.entries(COLUMN_MAPPING)) {
    const value = row[excelCol];
    
    if (value === undefined || value === null || value === '') {
      continue;
    }
    
    // Handle date fields
    if (appField.includes('Date')) {
      project[appField] = excelSerialToDate(value);
    }
    // Handle number fields
    else if (appField === 'contractValue' || appField === 'updatedContractValue' || appField === 'bankGuaranteeValue') {
      project[appField] = parseNumber(value);
    }
    // Handle percentage fields
    else if (appField === 'subContractorsWoPercentages') {
      // Will be handled in sub-contractor parsing
      project[appField] = value;
    }
    // Handle job allocation number (can be number or string)
    else if (appField === 'jobAllocationNumber') {
      project[appField] = typeof value === 'number' ? String(value) : cleanString(value);
    }
    // Handle all other string fields
    else {
      project[appField] = cleanString(value);
    }
  }
  
  // Parse client contacts
  project.clientContacts = parseClientContacts(row);
  
  // Parse sub-contractors
  project.subContractors = parseSubContractors(row);

  // Documents (links)
  project.documents = parseDocuments(row);
  
  // Remove temporary fields used for parsing
  delete project.clientContactsNames;
  delete project.clientContactsDesignations;
  delete project.clientContactsMobiles;
  delete project.clientContactsEmails;
  delete project.subContractorsNames;
  delete project.subContractorsProprietors;
  delete project.subContractorsMobiles;
  delete project.subContractorsEmails;
  delete project.subContractorsGstins;
  delete project.subContractorsWoPercentages;
  delete project.subContractorsWorkOrderNos;
  delete project.subContractorsWorkOrderDates;
  delete project.subContractorsWorkOrderLinks;
  
  // Generate ID if not present
  if (!project.id) {
    project.id = `proj_${project.jobAllocationNumber || index}_${Date.now()}`;
  }
  
  return project;
}

/**
 * Parse client contacts from row data
 */
function parseClientContacts(row) {
  const contacts = [];
  
  const names = splitMultipleValues(row['__EMPTY_21']);
  const designations = splitMultipleValues(row['__EMPTY_22']);
  const mobiles = splitMultipleValues(row['__EMPTY_23']);
  const emails = splitMultipleValues(row['__EMPTY_24']);
  
  const maxLength = Math.max(names.length, designations.length, mobiles.length, emails.length);
  
  for (let i = 0; i < maxLength; i++) {
    const name = names[i] || '';
    const designation = designations[i] || '';
    const mobile = mobiles[i] || '';
    const email = emails[i] || '';
    
    if (name || designation || mobile || email) {
      contacts.push({
        name: cleanString(name),
        designation: cleanString(designation),
        mobile: cleanString(mobile),
        email: cleanString(email)
      });
    }
  }
  
  return contacts.length > 0 ? contacts : [];
}

/**
 * Parse sub-contractors from row data
 */
function parseSubContractors(row) {
  const subContractors = [];
  
  const names = splitMultipleValues(row['__EMPTY_35']);
  const proprietors = splitMultipleValues(row['__EMPTY_36']);
  const mobiles = splitMultipleValues(row['__EMPTY_37']);
  const emails = splitMultipleValues(row['__EMPTY_38']);
  const gstins = splitMultipleValues(row['__EMPTY_39']);
  const woPercentages = splitMultipleValues(row['__EMPTY_40']);
  const workOrderNos = splitMultipleValues(row['__EMPTY_41']);
  const workOrderDates = splitMultipleValues(row['__EMPTY_42']);
  const workOrderLinks = splitMultipleValues(row['__EMPTY_43']);
  
  const maxLength = Math.max(
    names.length,
    proprietors.length,
    mobiles.length,
    emails.length,
    gstins.length,
    woPercentages.length,
    workOrderNos.length,
    workOrderDates.length,
    workOrderLinks.length
  );
  
  for (let i = 0; i < maxLength; i++) {
    const name = names[i] || '';
    const proprietor = proprietors[i] || '';
    const mobile = mobiles[i] || '';
    const email = emails[i] || '';
    const gstin = gstins[i] || '';
    const woPercentage = woPercentages[i] || '';
    const workOrderNo = workOrderNos[i] || '';
    const workOrderDate = workOrderDates[i] || '';
    const workOrderLink = workOrderLinks[i] || '';
    
    if (name || proprietor || mobile || email) {
      subContractors.push({
        name: cleanString(name),
        proprietor: cleanString(proprietor),
        mobile: cleanString(mobile),
        email: cleanString(email),
        gstin: cleanString(gstin),
        woOnPercentage: parsePercentage(woPercentage),
        workOrderNo: cleanString(workOrderNo),
        workOrderDate: excelSerialToDate(workOrderDate),
        workOrderUploadLink: cleanString(workOrderLink)
      });
    }
  }
  
  return subContractors.length > 0 ? subContractors : [];
}

function parseDocuments(row) {
  const docs = [];

  const clientWoPo = cleanString(row['__EMPTY_33']);
  if (clientWoPo) {
    // some cells have multiple links separated by ; or newlines
    for (const url of splitMultipleValues(clientWoPo)) {
      if (url) docs.push({ type: 'client_wo_po', label: 'Client WO/PO Upload', url });
    }
  }

  const agreement = cleanString(row['__EMPTY_34']);
  if (agreement) {
    for (const url of splitMultipleValues(agreement)) {
      if (url) docs.push({ type: 'client_agreement', label: 'Client contract agreement', url });
    }
  }

  // Subcontractor WO upload can be an URL or text like "mail at ..."
  const subWo = cleanString(row['__EMPTY_43']);
  if (subWo) {
    for (const url of splitMultipleValues(subWo)) {
      if (url) docs.push({ type: 'subcontract_wo', label: 'Sub-contractor Work Order', url });
    }
  }

  return docs;
}

/**
 * Transform multiple Excel rows
 */
export function transformExcelData(excelRows) {
  // Output a normalized "bundle" (related tables) but keep project aggregates for compatibility.
  const projects = [];
  const contacts = [];
  const subcontractors = [];
  const subcontractWorkOrders = [];
  const documents = [];
  const commercials = [];
  const dates = [];
  const bankGuarantees = [];
  const hrCompliance = [];
  
  for (let i = 0; i < excelRows.length; i++) {
    const project = transformExcelRow(excelRows[i], i);
    if (project) {
      const projectId = project.id;

      // Master project row (keep only master fields; sections go to their tables)
      projects.push({
        id: projectId,
        jobAllocationNumber: project.jobAllocationNumber || '',
        currentStatus: project.currentStatus || '',
        tenderRefNo: project.tenderRefNo || '',
        emdTenderFee: project.emdTenderFee || '',
        emdPaymentStatus: project.emdPaymentStatus || '',
        eicAtAakar: project.eicAtAakar || '',
        clientName: project.clientName || '',
        state: project.state || '',
        city: project.city || '',
        workName: project.workName || '',
        poWoLoADetails: project.poWoLoADetails || '',
        financialYear: project.financialYear || '',
        clientBillingAddress: project.clientBillingAddress || '',
        clientEmailCC: project.clientEmailCC || ''
      });

      // Contacts
      for (const c of project.clientContacts || []) {
        contacts.push({
          id: generateStableId('contact', projectId, c.email || c.mobile || c.name),
          projectId,
          name: c.name || '',
          designation: c.designation || '',
          mobile: c.mobile || '',
          email: c.email || ''
        });
      }

      // Subcontractors + work orders
      for (const s of project.subContractors || []) {
        const subcontractorId = generateStableId('sub', projectId, s.gstin || s.email || s.mobile || s.name);
        subcontractors.push({
          id: subcontractorId,
          projectId,
          name: s.name || '',
          proprietor: s.proprietor || '',
          mobile: s.mobile || '',
          email: s.email || '',
          gstin: s.gstin || ''
        });

        // The Excel row has "WO fields" per subcontractor entry; treat as one work order record per subcontractor line.
        if (s.workOrderNo || s.workOrderDate || s.workOrderUploadLink || s.woOnPercentage) {
          subcontractWorkOrders.push({
            id: generateStableId('swo', projectId, `${subcontractorId}_${s.workOrderNo || ''}_${s.workOrderDate || ''}`),
            projectId,
            subcontractorId,
            woOnPercentage: s.woOnPercentage ?? null,
            workOrderNo: s.workOrderNo || '',
            workOrderDate: s.workOrderDate ?? null,
            workOrderUploadLink: s.workOrderUploadLink || ''
          });
        }
      }

      // Documents
      for (const d of project.documents || []) {
        documents.push({
          id: generateStableId('doc', projectId, `${d.type}_${d.url}`),
          projectId,
          type: d.type,
          label: d.label || '',
          url: d.url || ''
        });
      }

      // Commercials
      commercials.push({
        id: generateStableId('comm', projectId, 'v1'),
        projectId,
        contractValue: project.contractValue ?? null,
        gstExtraOrIncluding: project.gstExtraOrIncluding || '',
        updatedContractValue: project.updatedContractValue ?? null
      });

      // Dates
      dates.push({
        id: generateStableId('dates', projectId, 'v1'),
        projectId,
        poWoLoADate: project.poWoLoADate ?? null,
        workStartDate: project.workStartDate ?? null,
        completionDateAsPerLOA: project.completionDateAsPerLOA ?? null,
        latestCompletionDate: project.latestCompletionDate ?? null,
        finalCompletionDate: project.finalCompletionDate ?? null
      });

      // Bank guarantee
      bankGuarantees.push({
        id: generateStableId('bg', projectId, 'v1'),
        projectId,
        status: project.bankGuaranteeStatus || '',
        value: project.bankGuaranteeValue ?? null,
        expiryDate: project.bankGuaranteeExpiryDate ?? null,
        claimExpiryDate: project.bankGuaranteeExpiryDateClaim || ''
      });

      // HR / compliance
      hrCompliance.push({
        id: generateStableId('hr', projectId, 'v1'),
        projectId,
        hrRequiredData: project.hrRequiredData || '',
        policyExpiredDate: project.policyExpiredDate ?? null,
        labourLicenseNo: project.labourLicenseNo || '',
        pfEsicStatus: project.pfEsicStatus || ''
      });
    }
  }
  
  return {
    projects,
    contacts,
    subcontractors,
    subcontractWorkOrders,
    documents,
    commercials,
    dates,
    bankGuarantees,
    hrCompliance
  };
}

function generateStableId(prefix, projectId, seed) {
  const s = `${prefix}_${projectId}_${seed || ''}`.toLowerCase().replace(/\s+/g, '_');
  // not cryptographically unique; good enough for deterministic IDs during import
  return s.length > 80 ? `${prefix}_${projectId}_${Math.abs(hashCode(s))}` : s;
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
