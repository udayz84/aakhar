import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Fab from '@mui/material/Fab';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// icons
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';

// project imports
import Transitions from 'ui-component/extended/Transitions';
import { getAllProjects, getProjectById } from 'services/storage';

const TYPING_SENTINEL = '__TYPING__';

function sanitizeNoDoubleQuotes(text) {
  return String(text || '')
    .replace(/["“”]/g, "'")
    .replace(/\u201C|\u201D/g, "'"); // extra safety for curly double quotes
}

const RESPONSE_SECTIONS = new Set([
  'Summary',
  'Key numbers',
  'Dates',
  'Bank guarantee',
  'HR compliance (if present)',
  'Documents (if present)',
  'Subcontractors (if present)'
]);

function isNullishValue(value) {
  const v = String(value || '').trim().toLowerCase();
  return v === '' || v === 'null' || v === 'none' || v === 'n/a' || v === 'na' || v === 'undefined';
}

function cleanAssistantResponse(text) {
  const raw = sanitizeNoDoubleQuotes(text);
  const lines = raw.split(/\r?\n/);

  // 1) Drop bullet lines like "- Field: null/none/N/A" and bullets missing a value.
  const filtered = lines.filter((line) => {
    const t = line.trim();
    if (!t.startsWith('- ')) return true;

    const after = t.slice(2);
    const idx = after.indexOf(':');
    if (idx < 0) return false; // bullet with no value label is not allowed

    const value = after.slice(idx + 1).trim();
    if (isNullishValue(value)) return false;
    return true;
  });

  // 2) Remove section headings that end up empty.
  const out = [];
  for (let i = 0; i < filtered.length; ) {
    const line = filtered[i];
    const header = line.trim();

    if (!RESPONSE_SECTIONS.has(header)) {
      out.push(line);
      i += 1;
      continue;
    }

    let j = i + 1;
    while (j < filtered.length && !RESPONSE_SECTIONS.has(filtered[j].trim())) j += 1;
    const block = filtered.slice(i + 1, j);
    const hasBullet = block.some((l) => l.trim().startsWith('- '));

    if (hasBullet) {
      out.push(line);
      out.push(...block);
    }
    i = j;
  }

  // 3) Tidy blank lines.
  const tidied = [];
  for (const l of out) {
    const isBlank = l.trim() === '';
    if (isBlank && (tidied.length === 0 || tidied[tidied.length - 1].trim() === '')) continue;
    tidied.push(l);
  }
  while (tidied.length && tidied[0].trim() === '') tidied.shift();
  while (tidied.length && tidied[tidied.length - 1].trim() === '') tidied.pop();

  return tidied.join('\n');
}

function safeGetPathname() {
  try {
    return window.location?.pathname || '/';
  } catch {
    return '/';
  }
}

function getProjectIdFromPath(pathname) {
  // matches: /projects/:id or /free/projects/:id (basename is handled by router; pathname includes it)
  const parts = (pathname || '').split('/').filter(Boolean);
  const idx = parts.findIndex((p) => p === 'projects');
  if (idx < 0) return null;
  const maybeId = parts[idx + 1];
  if (!maybeId || maybeId === 'new' || maybeId === 'import') return null;
  if (maybeId === 'edit') return null;
  // If URL is /projects/:id/edit, idx+1 is id, fine.
  return maybeId;
}

function pruneProjectList(projects, limit = 50) {
  return (Array.isArray(projects) ? projects : [])
    .slice(0, limit)
    .map((p) => ({
      id: p.id,
      jobAllocationNumber: p.jobAllocationNumber || '',
      currentStatus: p.currentStatus || '',
      clientName: p.clientName || '',
      workName: p.workName || '',
      city: p.city || '',
      state: p.state || '',
      contractValue: p.contractValue ?? null,
      workStartDate: p.workStartDate ?? null
    }));
}

function pruneProjectDetail(project) {
  if (!project || typeof project !== 'object') return null;

  const contacts = Array.isArray(project.clientContacts) ? project.clientContacts.slice(0, 10) : [];
  const subcontractors = Array.isArray(project.subContractors) ? project.subContractors.slice(0, 10) : [];
  const documents = Array.isArray(project.documents) ? project.documents.slice(0, 15) : [];

  return {
    id: project.id,
    jobAllocationNumber: project.jobAllocationNumber || '',
    currentStatus: project.currentStatus || '',
    eicAtAakar: project.eicAtAakar || '',
    tenderRefNo: project.tenderRefNo || '',
    financialYear: project.financialYear || '',
    clientName: project.clientName || '',
    state: project.state || '',
    city: project.city || '',
    workName: project.workName || '',
    poWoLoADetails: project.poWoLoADetails || '',
    clientBillingAddress: project.clientBillingAddress || '',
    contractValue: project.contractValue ?? null,
    gstExtraOrIncluding: project.gstExtraOrIncluding || '',
    updatedContractValue: project.updatedContractValue ?? null,
    poWoLoADate: project.poWoLoADate ?? null,
    workStartDate: project.workStartDate ?? null,
    completionDateAsPerLOA: project.completionDateAsPerLOA ?? null,
    latestCompletionDate: project.latestCompletionDate ?? null,
    finalCompletionDate: project.finalCompletionDate ?? null,
    bankGuaranteeStatus: project.bankGuaranteeStatus || '',
    bankGuaranteeValue: project.bankGuaranteeValue ?? null,
    bankGuaranteeExpiryDate: project.bankGuaranteeExpiryDate ?? null,
    bankGuaranteeExpiryDateClaim: project.bankGuaranteeExpiryDateClaim || '',
    hrCompliance: project.hrCompliance || null,
    clientWoPoUploadLink: project.clientWoPoUploadLink || '',
    clientContractAgreementLink: project.clientContractAgreementLink || '',
    clientContacts: contacts.map((c) => ({
      name: c.name || '',
      designation: c.designation || '',
      mobile: c.mobile || '',
      email: c.email || ''
    })),
    subContractors: subcontractors.map((s) => ({
      name: s.name || '',
      proprietor: s.proprietor || '',
      mobile: s.mobile || '',
      email: s.email || '',
      gstin: s.gstin || '',
      woOnPercentage: s.woOnPercentage ?? null,
      workOrderNo: s.workOrderNo || '',
      workOrderDate: s.workOrderDate ?? null,
      workOrderUploadLink: s.workOrderUploadLink || ''
    })),
    documents: documents.map((d) => ({
      type: d.type || '',
      label: d.label || '',
      url: d.url || ''
    }))
  };
}

function buildContextSnapshot() {
  const pathname = safeGetPathname();
  const projectId = getProjectIdFromPath(pathname);

  let projects = [];
  let projectDetail = null;
  try {
    projects = getAllProjects();
  } catch {
    projects = [];
  }

  if (projectId) {
    try {
      projectDetail = getProjectById(projectId);
    } catch {
      projectDetail = null;
    }
  }

  return {
    pathname,
    selectedProjectId: projectId,
    projects: pruneProjectList(projects, 60),
    selectedProject: pruneProjectDetail(projectDetail)
  };
}

function MessageBubble({ from, text }) {
  const isUser = from === 'user';
  const isTyping = !isUser && text === TYPING_SENTINEL;

  return (
    <Stack sx={{ width: '100%', alignItems: isUser ? 'flex-end' : 'flex-start' }}>
      <Box
        sx={(theme) => ({
          maxWidth: '85%',
          px: 1.5,
          py: 1,
          borderRadius: 2,
          bgcolor: isUser ? theme.palette.primary.main : theme.palette.background.paper,
          color: isUser ? theme.palette.primary.contrastText : theme.palette.text.primary,
          boxShadow: isUser ? 'none' : theme.vars?.customShadows?.z1 || theme.shadows[1],
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word'
        })}
      >
        {isTyping ? (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', py: 0.25 }}>
            {[0, 1, 2].map((i) => (
              <Box
                key={i}
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: 'text.secondary',
                  opacity: 0.4,
                  animation: 'helpchat-bounce 1.2s infinite',
                  animationDelay: `${i * 0.15}s`,
                  '@keyframes helpchat-bounce': {
                    '0%, 80%, 100%': { transform: 'translateY(0)', opacity: 0.35 },
                    '40%': { transform: 'translateY(-4px)', opacity: 0.9 }
                  }
                }}
              />
            ))}
          </Stack>
        ) : (
          <Typography variant="body2">{text}</Typography>
        )}
      </Box>
    </Stack>
  );
}

MessageBubble.propTypes = {
  from: PropTypes.oneOf(['user', 'bot']).isRequired,
  text: PropTypes.string.isRequired
};

export default function HelpChatbotWidget({
  title = 'Help',
  tooltip = 'Help',
  initialMessage = 'Hi! I’m your help assistant. How can I help?',
  bottomOffset = 24,
  rightOffset = 24
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => [{ id: 'm0', from: 'bot', text: initialMessage }]);
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);
  const inputRef = useRef(null);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  const handleToggle = () => setOpen((v) => !v);
  const handleClose = () => setOpen(false);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setInput('');
    const userMsg = { id: `u-${Date.now()}`, from: 'user', text: trimmed };
    const botId = `b-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const typingMsg = { id: botId, from: 'bot', text: TYPING_SENTINEL };

    const nextMessages = [...messages, userMsg, typingMsg];
    setMessages(nextMessages);
    setSending(true);

    try {
      const context = buildContextSnapshot();
      const resp = await fetch('/api/help-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ from: m.from, text: m.text })),
          context
        })
      });

      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json?.error || 'Failed to get response');

      const raw = (json?.answer || '').trim() || 'Sorry, I did not get a response. Please try again.';
      const answer = cleanAssistantResponse(raw);
      setMessages((prev) => prev.map((m) => (m.id === botId ? { ...m, text: answer } : m)));
    } catch (e) {
      const msg = e?.message || 'Something went wrong.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                text: cleanAssistantResponse(`Sorry — I couldn’t reach the help service.\n\n${msg}`)
              }
            : m
        )
      );
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (sending) return;
    // Re-focus the input after the bot finishes responding (sending toggles back to false).
    const t = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [sending, open]);

  useEffect(() => {
    listRef.current?.scrollTo?.({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <ClickAwayListener
      onClickAway={(event) => {
        // If panel isn't open, ignore.
        if (!open) return;
        // Clicking the FAB toggles open/close; allow it.
        const target = event?.target;
        if (target && target.closest?.('[data-helpchat-fab="true"]')) return;
        handleClose();
      }}
    >
      <Box
        sx={{
          position: 'fixed',
          right: { xs: 16, sm: rightOffset },
          bottom: { xs: 16, sm: bottomOffset },
          zIndex: (theme.zIndex?.drawer ?? 1200) + 10
        }}
      >
        <Transitions in={open} type="grow" position="bottom-right">
          <Box
            sx={{
              position: 'absolute',
              right: 0,
              bottom: 72,
              width: { xs: 'calc(100vw - 32px)', sm: 360 },
              maxWidth: 380
            }}
          >
            <Paper
              elevation={6}
              sx={{
                overflow: 'hidden',
                borderRadius: 3,
                border: `1px solid ${theme.palette.divider}`
              }}
            >
              <Box
                sx={{
                  px: 2,
                  py: 1.25,
                  bgcolor: theme.palette.primary.main,
                  color: theme.palette.primary.contrastText,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {title}
                </Typography>
                <IconButton aria-label="Close help chat" size="small" onClick={handleClose} sx={{ color: 'inherit' }}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>

              <Box
                ref={listRef}
                sx={{
                  px: 2,
                  py: 1.5,
                  height: 340,
                  overflowY: 'auto',
                  bgcolor: theme.palette.background.default
                }}
              >
                <Stack spacing={1.25}>
                  {messages.map((m) => (
                    <MessageBubble key={m.id} from={m.from} text={m.text} />
                  ))}
                </Stack>
              </Box>

              <Divider />

              <Box sx={{ p: 1.25, bgcolor: theme.palette.background.paper }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <TextField
                    inputRef={inputRef}
                    fullWidth
                    size="small"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message…"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  <IconButton aria-label="Send message" color="primary" onClick={handleSend} disabled={!canSend || sending}>
                    <SendIcon />
                  </IconButton>
                </Stack>
              </Box>
            </Paper>
          </Box>
        </Transitions>

        <Tooltip title={tooltip}>
          <Fab
            data-helpchat-fab="true"
            color="primary"
            onClick={handleToggle}
            aria-label="Open help chat"
            sx={{
              boxShadow: theme.vars?.customShadows?.primary || theme.shadows[8]
            }}
          >
            <ChatBubbleOutlineIcon />
          </Fab>
        </Tooltip>
      </Box>
    </ClickAwayListener>
  );
}

HelpChatbotWidget.propTypes = {
  title: PropTypes.string,
  tooltip: PropTypes.string,
  initialMessage: PropTypes.string,
  bottomOffset: PropTypes.number,
  rightOffset: PropTypes.number
};
