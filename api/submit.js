const TIMELINE_LABELS = {
  'asap':       'As soon as possible',
  '1-3months':  'Within 1–3 months',
  '3-6months':  '3–6 months out',
  'exploring':  'Just getting quotes for now',
};

const PROJECT_LABELS = {
  'attic':            'Attic',
  'crawlspace':       'Crawl Space',
  'walls':            'Walls',
  'basement':         'Basement / Rim Joists',
  'new-construction': 'New Construction',
  'other':            'Other / Not Sure',
};

function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    fullName, phone, email, zip,
    projectType, timeline, projectDesc,
  } = req.body || {};

  if (!fullName || !phone || !email || !zip || !projectDesc) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const projectLabel  = PROJECT_LABELS[projectType]  || projectType  || 'Not specified';
  const timelineLabel = TIMELINE_LABELS[timeline] || timeline || 'Not specified';
  const submittedAt   = new Date().toLocaleString('en-US', {
    timeZone:  'America/Los_Angeles',
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const row = (label, value) => `
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:10px 0;font-weight:700;width:140px;color:#4a5568;vertical-align:top;">${label}</td>
      <td style="padding:10px 0;">${value}</td>
    </tr>`;

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#1a202c;">
  <div style="background:#1e3a5f;padding:20px 24px;border-radius:8px 8px 0 0;">
    <h1 style="color:#fff;margin:0;font-size:1.15rem;font-weight:800;">
      New Lead — Inland NW Spray Foam Network
    </h1>
  </div>
  <div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px;padding:24px;">
    <table style="width:100%;border-collapse:collapse;">
      ${row('Name',           esc(fullName))}
      ${row('Phone',          `<a href="tel:${esc(phone)}" style="color:#2563eb;">${esc(phone)}</a>`)}
      ${row('Email',          `<a href="mailto:${esc(email)}" style="color:#2563eb;">${esc(email)}</a>`)}
      ${row('ZIP Code',       esc(zip))}
      ${row('Project Type',   esc(projectLabel))}
      ${row('Timeline',       esc(timelineLabel))}
      ${row('Project Details', esc(projectDesc).replace(/\n/g, '<br>'))}
    </table>
    <p style="margin:20px 0 0;padding:14px;background:#f7f9fc;border-radius:6px;font-size:0.83rem;color:#4a5568;">
      Submitted ${submittedAt} (Pacific Time)
    </p>
  </div>
</body></html>`;

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        from:    'Inland NW Spray Foam Network <onboarding@resend.dev>',
        to:      'tannermac11@gmail.com',
        subject: `New Lead: ${fullName} — ${projectLabel} (${zip})`,
        html,
      }),
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.json().catch(() => ({}));
      console.error('Resend error:', errBody);
      return res.status(500).json({ error: 'Email delivery failed' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Handler error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
