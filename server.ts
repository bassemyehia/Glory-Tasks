import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';

const app = express();
app.use(express.json({ limit: '10mb' }));

// Secure server storage for encrypted sync bundles
const dataDir = path.resolve('.data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const vaultsFile = path.join(dataDir, 'vaults.json');

interface VaultRecord {
  payload: string; // AES-GCM Encrypted JSON string (base64 ciphertext, iv, salt)
  updatedAt: string;
  revision: number;
}

let vaults: Record<string, VaultRecord> = {};
if (fs.existsSync(vaultsFile)) {
  try {
    vaults = JSON.parse(fs.readFileSync(vaultsFile, 'utf-8'));
  } catch {
    vaults = {};
  }
}

function saveVaults() {
  try {
    fs.writeFileSync(vaultsFile, JSON.stringify(vaults, null, 2));
  } catch (err) {
    console.error('Failed to persist vaults:', err);
  }
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'GloryTasks Encrypted Sync Service',
    timestamp: new Date().toISOString(),
  });
});

// Pull encrypted vault payload
app.get('/api/sync/:vaultId', (req, res) => {
  const { vaultId } = req.params;
  const vault = vaults[vaultId];
  if (!vault) {
    return res.json({ found: false, payload: null, revision: 0 });
  }
  return res.json({
    found: true,
    payload: vault.payload,
    revision: vault.revision,
    updatedAt: vault.updatedAt,
  });
});

// Push encrypted vault payload
app.post('/api/sync/:vaultId', (req, res) => {
  const { vaultId } = req.params;
  const { payload, revision } = req.body;

  if (!payload || typeof payload !== 'string') {
    return res.status(400).json({ error: 'Valid encrypted payload required' });
  }

  const current = vaults[vaultId];
  const nextRev = (current ? current.revision : 0) + 1;
  const finalRevision = typeof revision === 'number' && revision > (current?.revision || 0)
    ? revision
    : nextRev;

  vaults[vaultId] = {
    payload,
    revision: finalRevision,
    updatedAt: new Date().toISOString(),
  };

  saveVaults();

  return res.json({
    success: true,
    revision: vaults[vaultId].revision,
    updatedAt: vaults[vaultId].updatedAt,
  });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AuraTask server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
