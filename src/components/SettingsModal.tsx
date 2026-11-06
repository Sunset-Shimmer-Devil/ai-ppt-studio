import { useEffect, useState } from 'react';
import { Check, Loader2, Sparkles, X, Zap, Server, Cloud, KeyRound, Trash2 } from 'lucide-react';
import type { ProviderId, PublicSettings } from '../../shared/types';
import { clearApiKey, testSettings, updateSettings } from '../api';
import { toast } from './Toaster';

interface Props {
  open: boolean;
  settings: PublicSettings | null;
  onClose: () => void;
  onSaved: (s: PublicSettings) => void;
}

const PROVIDERS: { id: ProviderId; name: string; desc: string; icon: typeof Sparkles; tag?: string }[] = [
  {
    id: 'demo',
    name: '内置演示引擎',
    desc: '无需配置，开箱即用。用叙事模板生成结构完整的演示，随时可改。',
    icon: Sparkles,
    tag: '默认',
  },
  {
    id: 'openai',
    name: 'OpenAI 兼容 API',
    desc: '支持 OpenAI、DeepSeek、Moonshot、通义千问等兼容接口，内容更自由。',
    icon: Cloud,
  },
  {
    id: 'ollama',
    name: '本地 Ollama',
    desc: '模型跑在自己的电脑上，内容不出本机。需要先启动 Ollama 并拉取模型。',
    icon: Server,
  },
];

const PRESETS: Record<string, { baseUrl: string; model: string }> = {
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  ollama: { baseUrl: 'http://127.0.0.1:11434', model: 'deepseek-r1:7b' },
};

export function SettingsModal({ open, settings, onClose, onSaved }: Props) {
  const [provider, setProvider] = useState<ProviderId>('demo');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const s = settings;
    setProvider(s?.provider ?? 'demo');
    setBaseUrl(s?.baseUrl ?? 'https://api.openai.com/v1');
    setModel(s?.model ?? 'gpt-4o-mini');
    setApiKey('');
    setResult(null);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const choose = (id: ProviderId) => {
    setProvider(id);
    setResult(null);
    if (id === 'demo') return;
    const currentProvider = settings?.provider;
    const preset = PRESETS[id];
    if (!baseUrl || currentProvider !== id) setBaseUrl(preset.baseUrl);
    if (!model || currentProvider !== id) setModel(preset.model);
  };

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      const r = await testSettings({
        provider,
        baseUrl: provider === 'demo' ? '' : baseUrl,
        model: provider === 'demo' ? '' : model,
        apiKey: apiKey || undefined,
      });
      setResult(r);
    } catch (e) {
      setResult({ ok: false, message: (e as Error).message });
    } finally {
      setTesting(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const updated = await updateSettings({
        provider,
        baseUrl: provider === 'demo' ? settings?.baseUrl || 'https://api.openai.com/v1' : baseUrl.trim(),
        model: provider === 'demo' ? settings?.model || 'gpt-4o-mini' : model.trim(),
        ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
      });
      onSaved(updated);
      toast(
        provider === 'demo'
          ? '已切换到内置演示引擎'
          : `已保存 ${provider === 'openai' ? 'API' : 'Ollama'} 配置`,
      );
      onClose();
    } catch (e) {
      toast((e as Error).message || '保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const clearKey = async () => {
    try {
      const updated = await clearApiKey();
      onSaved(updated);
      setApiKey('');
      setResult(null);
      toast('已清除已保存的 API Key', 'info');
    } catch (e) {
      toast((e as Error).message || '操作失败', 'error');
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal settings-modal" role="dialog" aria-modal="true" aria-label="模型设置">
        <div className="modal-head">
          <div>
            <h2 className="modal-title">生成引擎</h2>
            <p className="modal-sub">选择谁来写你的演示。设置仅保存在本机服务端。</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="provider-list">
            {PROVIDERS.map((p) => {
              const Icon = p.icon;
              const active = provider === p.id;
              return (
                <button
                  key={p.id}
                  className={`provider-card ${active ? 'is-active' : ''}`}
                  onClick={() => choose(p.id)}
                  type="button"
                >
                  <span className="provider-icon">
                    <Icon size={18} />
                  </span>
                  <span className="provider-copy">
                    <span className="provider-name">
                      {p.name}
                      {p.tag && <em>{p.tag}</em>}
                    </span>
                    <span className="provider-desc">{p.desc}</span>
                  </span>
                  <span className={`radio ${active ? 'is-on' : ''}`}>{active && <Check size={12} />}</span>
                </button>
              );
            })}
          </div>

          {provider === 'demo' && (
            <div className="settings-note">
              <Zap size={15} />
              <span>
                内置引擎会根据主题、受众和语气搭出一条完整叙事线，并自动匹配版式。
                适合快速起草；接入模型后内容会更个性化。
              </span>
            </div>
          )}

          {provider === 'openai' && (
            <div className="settings-fields">
              <div className="field">
                <label className="field-label">API Base URL</label>
                <input
                  className="input"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  spellCheck={false}
                />
              </div>
              <div className="field">
                <label className="field-label">模型</label>
                <input
                  className="input"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                  spellCheck={false}
                />
              </div>
              <div className="field">
                <label className="field-label">API Key</label>
                <div className="input-with-icon">
                  <KeyRound size={15} />
                  <input
                    className="input"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={settings?.hasKey ? '已保存密钥，留空保持不变' : 'sk-...'}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <span className="field-hint">
                  密钥只存在本机 <code>server/data/settings.json</code>，不会返回给浏览器。
                </span>
              </div>
              {settings?.hasKey && (
                <button className="btn btn-quiet clear-key" type="button" onClick={clearKey}>
                  <Trash2 size={13} /> 清除已保存的密钥
                </button>
              )}
            </div>
          )}

          {provider === 'ollama' && (
            <div className="settings-fields">
              <div className="field">
                <label className="field-label">Ollama 地址</label>
                <input
                  className="input"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="http://127.0.0.1:11434"
                  spellCheck={false}
                />
              </div>
              <div className="field">
                <label className="field-label">模型名</label>
                <input
                  className="input"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="deepseek-r1:7b"
                  spellCheck={false}
                />
              </div>
              <span className="field-hint">
                先在终端运行 <code>ollama serve</code>，再执行 <code>ollama pull deepseek-r1:7b</code>。
                7B 模型生成一套 10 页演示约需 1–3 分钟。
              </span>
            </div>
          )}

          {provider !== 'demo' && (
            <div className="test-row">
              <button className="btn btn-ghost" onClick={runTest} disabled={testing || !baseUrl.trim() || !model.trim()}>
                {testing ? <Loader2 size={14} className="spin" /> : <Server size={14} />}
                {testing ? '正在连接…' : '测试连接'}
              </button>
              {result && (
                <div className={`test-result ${result.ok ? 'is-ok' : 'is-bad'}`}>
                  {result.ok ? <Check size={13} /> : <X size={13} />}
                  <span>{result.message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-foot">
          <span className="modal-hint">更改会立即影响下一次生成</span>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              取消
            </button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving && <Loader2 size={14} className="spin" />}
              保存设置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
