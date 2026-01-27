// ==============================|| STORAGE (NORMALIZED V2) ||============================== //

/**
 * V2 storage is normalized into multiple tables, all linked by `projectId`.
 *
 * We keep the exported API mostly compatible with the earlier “single array” version:
 * - `getAllProjects()` returns an *aggregate* list (flattened for UI).
 * - `getProjectById()` returns an *aggregate* project (with sections/arrays).
 *
 * This makes it easy to build dashboards and filter by sections later.
 */

const V1_STORAGE_KEY = 'aakhar_projects'; // legacy flat array
const V2_VERSION_KEY = 'aakhar_storage_version';
const V2_VERSION = 2;

const KEYS = {
  projects: 'aakhar_v2_projects',
  clients: 'aakhar_v2_clients',
  contacts: 'aakhar_v2_contacts',
  subcontractors: 'aakhar_v2_subcontractors',
  subcontractWorkOrders: 'aakhar_v2_subcontract_work_orders',
  documents: 'aakhar_v2_documents',
  commercials: 'aakhar_v2_commercials',
  dates: 'aakhar_v2_project_dates',
  bankGuarantees: 'aakhar_v2_bank_guarantees',
  hrCompliance: 'aakhar_v2_hr_compliance'
};

function nowIso() {
  return new Date().toISOString();
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readTable(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error(`Error reading storage key ${key}:`, e);
    return [];
  }
}

function writeTable(key, rows) {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
    return true;
  } catch (e) {
    console.error(`Error writing storage key ${key}:`, e);
    return false;
  }
}

function ensureV2() {
  const version = Number(localStorage.getItem(V2_VERSION_KEY) || 0);
  if (version === V2_VERSION) return;

  // If legacy data exists, migrate once.
  const legacyRaw = localStorage.getItem(V1_STORAGE_KEY);
  if (legacyRaw) {
    try {
      const legacyProjects = JSON.parse(legacyRaw) || [];
      if (Array.isArray(legacyProjects) && legacyProjects.length) {
        bulkImportProjects(legacyProjects, { updateExisting: false, skipDuplicates: true, _isMigration: true });
      }
    } catch (e) {
      console.error('Failed to migrate legacy storage:', e);
    }
  }

  localStorage.setItem(V2_VERSION_KEY, String(V2_VERSION));
}

// ---------- V2 helpers (upserts) ----------

function upsertClient({ name }) {
  const cleanedName = (name || '').trim();
  if (!cleanedName) return null;

  const clients = readTable(KEYS.clients);
  const existing = clients.find((c) => c.name.toLowerCase() === cleanedName.toLowerCase());
  if (existing) return existing;

  const client = { id: generateId('client'), name: cleanedName, createdAt: nowIso(), updatedAt: nowIso() };
  clients.push(client);
  writeTable(KEYS.clients, clients);
  return client;
}

function upsertProjectMaster(project) {
  const projects = readTable(KEYS.projects);
  const idx = projects.findIndex((p) => p.id === project.id);
  const row = {
    ...project,
    createdAt: project.createdAt || nowIso(),
    updatedAt: nowIso()
  };

  if (idx >= 0) {
    projects[idx] = row;
  } else {
    projects.push(row);
  }
  writeTable(KEYS.projects, projects);
  return row;
}

function replaceByProjectId(key, projectId, newRows) {
  const rows = readTable(key);
  const filtered = rows.filter((r) => r.projectId !== projectId);
  writeTable(key, [...filtered, ...newRows]);
}

function getProjectMasterById(id) {
  const projects = readTable(KEYS.projects);
  return projects.find((p) => p.id === id) || null;
}

function getProjectIdByJan(jan) {
  if (!jan) return null;
  const projects = readTable(KEYS.projects);
  const existing = projects.find((p) => p.jobAllocationNumber === jan);
  return existing?.id || null;
}

// ---------- Aggregation for UI ----------

function buildAggregateProject(projectId) {
  const master = getProjectMasterById(projectId);
  if (!master) return null;

  const commercials = readTable(KEYS.commercials).find((r) => r.projectId === projectId) || null;
  const dates = readTable(KEYS.dates).find((r) => r.projectId === projectId) || null;
  const bg = readTable(KEYS.bankGuarantees).find((r) => r.projectId === projectId) || null;
  const hr = readTable(KEYS.hrCompliance).find((r) => r.projectId === projectId) || null;
  const contacts = readTable(KEYS.contacts).filter((r) => r.projectId === projectId);
  const subcontractors = readTable(KEYS.subcontractors).filter((r) => r.projectId === projectId);
  const subcontractWos = readTable(KEYS.subcontractWorkOrders).filter((r) => r.projectId === projectId);
  const documents = readTable(KEYS.documents).filter((r) => r.projectId === projectId);

  // Hydrate subcontractor work orders onto subcontractor objects (best-effort join)
  const subcontractorsHydrated = subcontractors.map((s) => {
    const workOrders = subcontractWos.filter((wo) => wo.subcontractorId === s.id);
    const firstWo = workOrders[0];
    // Back-compat: expose the “single-row” fields the current UI expects
    return {
      ...s,
      woOnPercentage: firstWo?.woOnPercentage ?? null,
      workOrderNo: firstWo?.workOrderNo || '',
      workOrderDate: firstWo?.workOrderDate ?? null,
      workOrderUploadLink: firstWo?.workOrderUploadLink || '',
      workOrders
    };
  });

  // Back-compat document shortcuts
  const clientWoPoUploadLink = documents.find((d) => d.type === 'client_wo_po')?.url || '';
  const clientContractAgreementLink = documents.find((d) => d.type === 'client_agreement')?.url || '';

  return {
    ...master,
    // keep some old flat names for UI compatibility
    contractValue: commercials?.contractValue ?? null,
    gstExtraOrIncluding: commercials?.gstExtraOrIncluding ?? '',
    updatedContractValue: commercials?.updatedContractValue ?? null,
    bankGuaranteeStatus: bg?.status ?? '',
    bankGuaranteeValue: bg?.value ?? null,
    bankGuaranteeExpiryDate: bg?.expiryDate ?? null,
    bankGuaranteeExpiryDateClaim: bg?.claimExpiryDate ?? '',
    poWoLoADate: dates?.poWoLoADate ?? null,
    workStartDate: dates?.workStartDate ?? null,
    completionDateAsPerLOA: dates?.completionDateAsPerLOA ?? null,
    latestCompletionDate: dates?.latestCompletionDate ?? null,
    finalCompletionDate: dates?.finalCompletionDate ?? null,
    clientContacts: contacts,
    subContractors: subcontractorsHydrated,
    documents,
    clientWoPoUploadLink,
    clientContractAgreementLink,
    hrCompliance: hr
  };
}

function buildAggregateListRow(projectId) {
  const agg = buildAggregateProject(projectId);
  if (!agg) return null;
  return {
    id: agg.id,
    jobAllocationNumber: agg.jobAllocationNumber,
    currentStatus: agg.currentStatus,
    clientName: agg.clientName,
    state: agg.state,
    city: agg.city,
    workName: agg.workName,
    contractValue: agg.contractValue,
    workStartDate: agg.workStartDate
  };
}

// ==============================|| PUBLIC API (compatible) ||============================== //

export function getAllProjects() {
  ensureV2();
  const masters = readTable(KEYS.projects);
  return masters.map((p) => buildAggregateListRow(p.id)).filter(Boolean);
}

export function getProjectById(id) {
  ensureV2();
  return buildAggregateProject(id);
}

// ==============================|| SECTION QUERIES (for dedicated screens) ||============================== //

export function getAllHrComplianceRows() {
  ensureV2();
  const masters = readTable(KEYS.projects);
  const byId = new Map(masters.map((p) => [p.id, p]));
  const hrRows = readTable(KEYS.hrCompliance);

  return hrRows.map((hr) => {
    const p = byId.get(hr.projectId) || {};
    return {
      id: hr.id,
      projectId: hr.projectId,
      jobAllocationNumber: p.jobAllocationNumber || '',
      clientName: p.clientName || '',
      currentStatus: p.currentStatus || '',
      hrRequiredData: hr.hrRequiredData || '',
      policyExpiredDate: hr.policyExpiredDate ?? null,
      labourLicenseNo: hr.labourLicenseNo || '',
      pfEsicStatus: hr.pfEsicStatus || ''
    };
  });
}

export function getAllBankGuaranteeRows() {
  ensureV2();
  const masters = readTable(KEYS.projects);
  const byId = new Map(masters.map((p) => [p.id, p]));
  const bgRows = readTable(KEYS.bankGuarantees);

  return bgRows.map((bg) => {
    const p = byId.get(bg.projectId) || {};
    return {
      id: bg.id,
      projectId: bg.projectId,
      jobAllocationNumber: p.jobAllocationNumber || '',
      clientName: p.clientName || '',
      currentStatus: p.currentStatus || '',
      status: bg.status || '',
      value: bg.value ?? null,
      expiryDate: bg.expiryDate ?? null,
      claimExpiryDate: bg.claimExpiryDate || ''
    };
  });
}

export function getAllDocumentsRows() {
  ensureV2();
  const masters = readTable(KEYS.projects);
  const byId = new Map(masters.map((p) => [p.id, p]));
  const docs = readTable(KEYS.documents);

  return docs.map((d) => {
    const p = byId.get(d.projectId) || {};
    return {
      id: d.id,
      projectId: d.projectId,
      jobAllocationNumber: p.jobAllocationNumber || '',
      clientName: p.clientName || '',
      type: d.type || 'link',
      label: d.label || '',
      url: d.url || ''
    };
  });
}

export function getAllSubcontractorRows() {
  ensureV2();
  const masters = readTable(KEYS.projects);
  const byId = new Map(masters.map((p) => [p.id, p]));
  const subs = readTable(KEYS.subcontractors);
  const wos = readTable(KEYS.subcontractWorkOrders);

  const woBySubId = new Map();
  for (const wo of wos) {
    const list = woBySubId.get(wo.subcontractorId) || [];
    list.push(wo);
    woBySubId.set(wo.subcontractorId, list);
  }

  return subs.map((s) => {
    const p = byId.get(s.projectId) || {};
    const firstWo = (woBySubId.get(s.id) || [])[0] || {};
    return {
      id: s.id,
      projectId: s.projectId,
      jobAllocationNumber: p.jobAllocationNumber || '',
      clientName: p.clientName || '',
      subcontractorName: s.name || '',
      proprietor: s.proprietor || '',
      mobile: s.mobile || '',
      email: s.email || '',
      gstin: s.gstin || '',
      woOnPercentage: firstWo.woOnPercentage ?? null,
      workOrderNo: firstWo.workOrderNo || '',
      workOrderDate: firstWo.workOrderDate ?? null,
      workOrderUploadLink: firstWo.workOrderUploadLink || ''
    };
  });
}

export function getBankGuaranteesExpiringWithin(days = 30) {
  const rows = getAllBankGuaranteeRows();
  const now = new Date();
  const ms = days * 24 * 60 * 60 * 1000;
  return rows.filter((r) => {
    if (!r.expiryDate) return false;
    const d = new Date(r.expiryDate);
    return !Number.isNaN(d.valueOf()) && d >= now && d.getTime() <= now.getTime() + ms;
  });
}

/**
 * Add a new project (creates/updates related “sections” too).
 * This is used by the manual Project form.
 */
export function addProject(projectAggregate) {
  ensureV2();
  const projectId = projectAggregate.id || generateId('proj');

  // Client (optional “table”)
  const client = upsertClient({ name: projectAggregate.clientName });

  // Master
  const master = upsertProjectMaster({
    id: projectId,
    jobAllocationNumber: projectAggregate.jobAllocationNumber || '',
    currentStatus: projectAggregate.currentStatus || '',
    eicAtAakar: projectAggregate.eicAtAakar || '',
    tenderRefNo: projectAggregate.tenderRefNo || '',
    clientId: client?.id || null,
    clientName: projectAggregate.clientName || '',
    state: projectAggregate.state || '',
    city: projectAggregate.city || '',
    workName: projectAggregate.workName || '',
    poWoLoADetails: projectAggregate.poWoLoADetails || '',
    financialYear: projectAggregate.financialYear || '',
    clientBillingAddress: projectAggregate.clientBillingAddress || '',
    clientEmailCC: projectAggregate.clientEmailCC || ''
  });

  // Sections (replace)
  replaceByProjectId(KEYS.commercials, projectId, [
    {
      id: generateId('comm'),
      projectId,
      contractValue: projectAggregate.contractValue ?? null,
      gstExtraOrIncluding: projectAggregate.gstExtraOrIncluding || '',
      updatedContractValue: projectAggregate.updatedContractValue ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso()
    }
  ]);

  replaceByProjectId(KEYS.dates, projectId, [
    {
      id: generateId('dates'),
      projectId,
      poWoLoADate: projectAggregate.poWoLoADate ?? null,
      workStartDate: projectAggregate.workStartDate ?? null,
      completionDateAsPerLOA: projectAggregate.completionDateAsPerLOA ?? null,
      latestCompletionDate: projectAggregate.latestCompletionDate ?? null,
      finalCompletionDate: projectAggregate.finalCompletionDate ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso()
    }
  ]);

  replaceByProjectId(KEYS.bankGuarantees, projectId, [
    {
      id: generateId('bg'),
      projectId,
      status: projectAggregate.bankGuaranteeStatus || '',
      value: projectAggregate.bankGuaranteeValue ?? null,
      expiryDate: projectAggregate.bankGuaranteeExpiryDate ?? null,
      claimExpiryDate: projectAggregate.bankGuaranteeExpiryDateClaim || '',
      createdAt: nowIso(),
      updatedAt: nowIso()
    }
  ]);

  replaceByProjectId(KEYS.hrCompliance, projectId, [
    {
      id: generateId('hr'),
      projectId,
      hrRequiredData: projectAggregate.hrRequiredData || '',
      policyExpiredDate: projectAggregate.policyExpiredDate ?? null,
      labourLicenseNo: projectAggregate.labourLicenseNo || '',
      pfEsicStatus: projectAggregate.pfEsicStatus || '',
      createdAt: nowIso(),
      updatedAt: nowIso()
    }
  ]);

  // Contacts / subcontractors / documents can come from import; form currently doesn’t edit them deeply.
  if (Array.isArray(projectAggregate.clientContacts)) {
    replaceByProjectId(
      KEYS.contacts,
      projectId,
      projectAggregate.clientContacts.map((c) => ({
        id: c.id || generateId('contact'),
        projectId,
        name: c.name || '',
        designation: c.designation || '',
        mobile: c.mobile || '',
        email: c.email || '',
        createdAt: nowIso(),
        updatedAt: nowIso()
      }))
    );
  }

  if (Array.isArray(projectAggregate.subContractors)) {
    // Flatten into subcontractors + (optional) workOrders if provided.
    const subs = [];
    const wos = [];
    for (const s of projectAggregate.subContractors) {
      const subId = s.id || generateId('sub');
      subs.push({
        id: subId,
        projectId,
        name: s.name || '',
        proprietor: s.proprietor || '',
        mobile: s.mobile || '',
        email: s.email || '',
        gstin: s.gstin || '',
        createdAt: nowIso(),
        updatedAt: nowIso()
      });
      if (Array.isArray(s.workOrders)) {
        for (const wo of s.workOrders) {
          wos.push({
            id: wo.id || generateId('swo'),
            projectId,
            subcontractorId: subId,
            woOnPercentage: wo.woOnPercentage ?? null,
            workOrderNo: wo.workOrderNo || '',
            workOrderDate: wo.workOrderDate ?? null,
            workOrderUploadLink: wo.workOrderUploadLink || '',
            createdAt: nowIso(),
            updatedAt: nowIso()
          });
        }
      } else {
        // Back-compat: single WO fields in subcontractor object
        if (s.workOrderNo || s.workOrderDate || s.workOrderUploadLink || s.woOnPercentage) {
          wos.push({
            id: generateId('swo'),
            projectId,
            subcontractorId: subId,
            woOnPercentage: s.woOnPercentage ?? null,
            workOrderNo: s.workOrderNo || '',
            workOrderDate: s.workOrderDate ?? null,
            workOrderUploadLink: s.workOrderUploadLink || '',
            createdAt: nowIso(),
            updatedAt: nowIso()
          });
        }
      }
    }
    replaceByProjectId(KEYS.subcontractors, projectId, subs);
    replaceByProjectId(KEYS.subcontractWorkOrders, projectId, wos);
  }

  if (Array.isArray(projectAggregate.documents)) {
    replaceByProjectId(
      KEYS.documents,
      projectId,
      projectAggregate.documents.map((d) => ({
        id: d.id || generateId('doc'),
        projectId,
        type: d.type || 'link',
        label: d.label || '',
        url: d.url || '',
        createdAt: nowIso(),
        updatedAt: nowIso()
      }))
    );
  }

  return buildAggregateProject(master.id);
}

export function updateProject(id, updatesAggregate) {
  ensureV2();
  const existing = buildAggregateProject(id);
  if (!existing) throw new Error(`Project with id ${id} not found`);

  return addProject({ ...existing, ...updatesAggregate, id });
}

export function deleteProject(id) {
  ensureV2();
  const projects = readTable(KEYS.projects);
  const filtered = projects.filter((p) => p.id !== id);
  writeTable(KEYS.projects, filtered);

  // Remove related rows
  for (const key of [
    KEYS.contacts,
    KEYS.subcontractors,
    KEYS.subcontractWorkOrders,
    KEYS.documents,
    KEYS.commercials,
    KEYS.dates,
    KEYS.bankGuarantees,
    KEYS.hrCompliance
  ]) {
    const rows = readTable(key);
    writeTable(
      key,
      rows.filter((r) => r.projectId !== id)
    );
  }

  return filtered.length < projects.length;
}

/**
 * Bulk import:
 * - Accepts either a V2 “bundle” ({ projects:[], contacts:[], ... }) OR a legacy array of flat projects.
 */
export function bulkImportProjects(input, options = {}) {
  ensureV2();
  const { updateExisting = false, skipDuplicates = true, _isMigration = false } = options;

  const bundle = normalizeImportInputToBundle(input);
  const incomingProjects = bundle.projects || [];

  const existingMasters = readTable(KEYS.projects);
  const existingByJan = new Map(existingMasters.filter((p) => p.jobAllocationNumber).map((p) => [p.jobAllocationNumber, p.id]));

  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const p of incomingProjects) {
    const jan = p.jobAllocationNumber || '';
    const existingId = jan ? existingByJan.get(jan) : null;

    if (existingId) {
      if (!updateExisting) {
        skipped++;
        continue;
      }
      // Update: rewrite project + related sections by filtering bundle rows for this projectId
      importOneProjectBundle(existingId, p, bundle, { forceProjectId: existingId });
      updated++;
    } else {
      // Add new
      const createdId = importOneProjectBundle(null, p, bundle);
      existingByJan.set(jan, createdId);
      added++;
    }
  }

  // If this is a migration, we keep the old V1 key but it’s no longer used.
  if (_isMigration) {
    // no-op
  }

  return {
    added,
    updated,
    skipped,
    total: readTable(KEYS.projects).length
  };
}

function importOneProjectBundle(existingId, projectAggregate, bundle, { forceProjectId } = {}) {
  const projectId = forceProjectId || existingId || projectAggregate.id || generateId('proj');

  // Master + sections via addProject (it will replace-by-projectId for sections it receives)
  // Build aggregate object expected by addProject()
  const agg = {
    ...projectAggregate,
    id: projectId,
    clientContacts: (bundle.contacts || []).filter((c) => c.projectId === projectAggregate.id || c.projectId === projectId),
    subContractors: (bundle.subcontractors || [])
      .filter((s) => s.projectId === projectAggregate.id || s.projectId === projectId)
      .map((s) => ({
        ...s,
        workOrders: (bundle.subcontractWorkOrders || []).filter(
          (wo) => (wo.projectId === projectAggregate.id || wo.projectId === projectId) && wo.subcontractorId === s.id
        )
      })),
    documents: (bundle.documents || []).filter((d) => d.projectId === projectAggregate.id || d.projectId === projectId),
    // sections are carried on root fields already
    hrRequiredData: projectAggregate.hrRequiredData,
    policyExpiredDate: projectAggregate.policyExpiredDate,
    labourLicenseNo: projectAggregate.labourLicenseNo,
    pfEsicStatus: projectAggregate.pfEsicStatus,
    bankGuaranteeStatus: projectAggregate.bankGuaranteeStatus,
    bankGuaranteeValue: projectAggregate.bankGuaranteeValue,
    bankGuaranteeExpiryDate: projectAggregate.bankGuaranteeExpiryDate,
    bankGuaranteeExpiryDateClaim: projectAggregate.bankGuaranteeExpiryDateClaim
  };

  addProject(agg);
  return projectId;
}

function normalizeImportInputToBundle(input) {
  // V2 bundle
  if (input && typeof input === 'object' && !Array.isArray(input) && Array.isArray(input.projects)) {
    return input;
  }

  // Legacy: array of flat projects
  if (Array.isArray(input)) {
    const projects = [];
    const contacts = [];
    const subcontractors = [];
    const subcontractWorkOrders = [];
    const documents = [];

    for (const p of input) {
      const projectId = p.id || generateId('proj');

      projects.push({
        id: projectId,
        jobAllocationNumber: p.jobAllocationNumber || '',
        currentStatus: p.currentStatus || '',
        eicAtAakar: p.eicAtAakar || '',
        tenderRefNo: p.tenderRefNo || '',
        clientName: p.clientName || '',
        state: p.state || '',
        city: p.city || '',
        workName: p.workName || '',
        poWoLoADetails: p.poWoLoADetails || '',
        financialYear: p.financialYear || '',
        clientBillingAddress: p.clientBillingAddress || '',
        clientEmailCC: p.clientEmailCC || '',
        // sections as root fields (for addProject)
        contractValue: p.contractValue ?? null,
        gstExtraOrIncluding: p.gstExtraOrIncluding || '',
        updatedContractValue: p.updatedContractValue ?? null,
        poWoLoADate: p.poWoLoADate ?? null,
        workStartDate: p.workStartDate ?? null,
        completionDateAsPerLOA: p.completionDateAsPerLOA ?? null,
        latestCompletionDate: p.latestCompletionDate ?? null,
        finalCompletionDate: p.finalCompletionDate ?? null,
        bankGuaranteeStatus: p.bankGuaranteeStatus || '',
        bankGuaranteeValue: p.bankGuaranteeValue ?? null,
        bankGuaranteeExpiryDate: p.bankGuaranteeExpiryDate ?? null,
        bankGuaranteeExpiryDateClaim: p.bankGuaranteeExpiryDateClaim || '',
        hrRequiredData: p.hrRequiredData || '',
        policyExpiredDate: p.policyExpiredDate ?? null,
        labourLicenseNo: p.labourLicenseNo || '',
        pfEsicStatus: p.pfEsicStatus || ''
      });

      if (Array.isArray(p.clientContacts)) {
        for (const c of p.clientContacts) {
          contacts.push({
            id: c.id || generateId('contact'),
            projectId,
            name: c.name || '',
            designation: c.designation || '',
            mobile: c.mobile || '',
            email: c.email || ''
          });
        }
      }

      // Documents from old flat links
      if (p.clientWoPoUploadLink) {
        documents.push({ id: generateId('doc'), projectId, type: 'client_wo_po', label: 'Client WO/PO Upload', url: p.clientWoPoUploadLink });
      }
      if (p.clientContractAgreementLink) {
        documents.push({
          id: generateId('doc'),
          projectId,
          type: 'client_agreement',
          label: 'Client contract agreement',
          url: p.clientContractAgreementLink
        });
      }

      if (Array.isArray(p.subContractors)) {
        for (const s of p.subContractors) {
          const subId = s.id || generateId('sub');
          subcontractors.push({
            id: subId,
            projectId,
            name: s.name || '',
            proprietor: s.proprietor || '',
            mobile: s.mobile || '',
            email: s.email || '',
            gstin: s.gstin || ''
          });
          subcontractWorkOrders.push({
            id: generateId('swo'),
            projectId,
            subcontractorId: subId,
            woOnPercentage: s.woOnPercentage ?? null,
            workOrderNo: s.workOrderNo || '',
            workOrderDate: s.workOrderDate ?? null,
            workOrderUploadLink: s.workOrderUploadLink || ''
          });
        }
      }
    }

    return { projects, contacts, subcontractors, subcontractWorkOrders, documents };
  }

  return { projects: [] };
}

export function clearAllProjects() {
  // Clear V2
  for (const key of Object.values(KEYS)) {
    localStorage.removeItem(key);
  }
  localStorage.removeItem(V2_VERSION_KEY);
  // Keep V1 for safety (optional); you can clear it too if you want:
  // localStorage.removeItem(V1_STORAGE_KEY);
}
