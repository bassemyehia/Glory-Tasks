import React, { useState } from 'react';
import {
  X,
  Shield,
  Copy,
  Check,
  RefreshCw,
  Smartphone,
  Laptop,
  ArrowRight,
  Lock,
  KeyRound,
  DownloadCloud,
  UploadCloud,
} from 'lucide-react';
import { ActiveVault } from '../services/sync';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  vault: ActiveVault | null;
  onConnectVault: (vaultId: string, passkey: string) => Promise<{ success: boolean; error?: string }>;
  onManualSync: () => Promise<void>;
  isSyncing: boolean;
  lastSyncedAt: string | null;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  onClose,
  vault,
  onConnectVault,
  onManualSync,
  isSyncing,
  lastSyncedAt,
}) => {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [inputVaultId, setInputVaultId] = useState('');
  const [inputPasskey, setInputPasskey] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectSuccess, setConnectSuccess] = useState(false);

  if (!isOpen) return null;

  const handleCopyId = () => {
    if (!vault) return;
    navigator.clipboard.writeText(vault.vaultId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleCopyKey = () => {
    if (!vault) return;
    navigator.clipboard.writeText(vault.passkey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVaultId.trim() || !inputPasskey.trim()) return;

    setIsConnecting(true);
    setConnectError(null);
    setConnectSuccess(false);

    const result = await onConnectVault(inputVaultId.trim(), inputPasskey.trim());
    setIsConnecting(false);

    if (result.success) {
      setConnectSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setConnectError(result.error || 'Connection failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Encrypted Multi-Device Sync
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-slate-400">
                End-to-end AES-256-GCM zero-knowledge encryption
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs">
          {/* Security Banner */}
          <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-stone-600 dark:text-slate-300 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Zero Plaintext Data on Server</span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              Your tasks are encrypted directly in your browser using PBKDF2 & AES-GCM before being sent over the network. The server database only stores encrypted binary ciphertext.
            </p>
          </div>

          {/* Current Device Credentials */}
          {vault && (
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                This Device's Sync Vault
              </div>

              <div className="space-y-2">
                {/* Vault ID */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700">
                  <div>
                    <div className="text-[10px] text-stone-400 uppercase font-semibold">Vault ID</div>
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {vault.vaultId}
                    </div>
                  </div>
                  <button
                    onClick={handleCopyId}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-white dark:bg-slate-700 text-stone-600 dark:text-slate-200 border border-stone-200 dark:border-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
                  >
                    {copiedId ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {/* Vault Passkey */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700">
                  <div>
                    <div className="text-[10px] text-stone-400 uppercase font-semibold">Secret Encryption Key</div>
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {vault.passkey}
                    </div>
                  </div>
                  <button
                    onClick={handleCopyKey}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-white dark:bg-slate-700 text-stone-600 dark:text-slate-200 border border-stone-200 dark:border-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
                  >
                    {copiedKey ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Status & Sync Trigger */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-stone-500 dark:text-slate-400">
                  {lastSyncedAt
                    ? `Last synced: ${new Date(lastSyncedAt).toLocaleTimeString()}`
                    : 'Synced with cloud'}
                </span>
                <button
                  onClick={onManualSync}
                  disabled={isSyncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing...' : 'Sync Cloud Now'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Connect Another Device Section */}
          <div className="pt-4 border-t border-stone-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2">
              <Laptop className="w-4 h-4 text-blue-500" />
              <Smartphone className="w-4 h-4 text-blue-500 -ml-1" />
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                Connect to Existing Vault
              </div>
            </div>

            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              To access your tasks on another phone, tablet, or browser, enter your Vault ID and Secret Key below:
            </p>

            <form onSubmit={handleConnect} className="space-y-2.5">
              <div>
                <input
                  type="text"
                  placeholder="Vault ID (e.g. e819ad37ff9a)"
                  value={inputVaultId}
                  onChange={(e) => setInputVaultId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-xs"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Secret Encryption Key (e.g. 7X3k-9M2a-...)"
                  value={inputPasskey}
                  onChange={(e) => setInputPasskey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-xs"
                />
              </div>

              {connectError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {connectError}
                </p>
              )}

              {connectSuccess && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Successfully connected & decrypted tasks!
                </p>
              )}

              <button
                type="submit"
                disabled={isConnecting || !inputVaultId.trim() || !inputPasskey.trim()}
                className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-medium text-xs transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <span>{isConnecting ? 'Decrypting & Connecting...' : 'Connect & Decrypt Vault'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
