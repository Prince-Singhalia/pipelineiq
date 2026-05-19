import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import * as projectsApi from '../api/projects';
import * as analyticsApi from '../api/analytics';
import * as pipelinesApi from '../api/pipelines';
import * as reportsApi from '../api/reports';
import StatCard from '../components/Cards/StatCard';
import PipelineDurationChart from '../components/Charts/PipelineDurationChart';
import SuccessRateChart from '../components/Charts/SuccessRateChart';
import StepWaterfallChart from '../components/Charts/StepWaterfallChart';
import CostTrendChart from '../components/Charts/CostTrendChart';
import Badge from '../components/Shared/Badge';
import Button from '../components/Shared/Button';
import Table from '../components/Shared/Table';
const TABS = ['Overview', 'Flaky Tests', 'Cost Report', 'Failure Analysis', 'Settings'];

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return <Button variant="secondary" size="sm" onClick={copy}>{copied ? 'Copied!' : 'Copy'}</Button>;
}

export default function ProjectDetail() {
  const { id } = useParams();
  const [tab, setTab] = useState('Overview');
  const [project, setProject] = useState(null);
  const [summary, setSummary] = useState(null);
  const [durationTrend, setDurationTrend] = useState([]);
  const [stepBreakdown, setStepBreakdown] = useState([]);
  const [flakyTests, setFlakyTests] = useState([]);
  const [cost, setCost] = useState(null);
  const [failureAnalysis, setFailureAnalysis] = useState(null);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({ hourly_rate: 50, team_size: 5 });
  const [reportUrl, setReportUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const baseUrl = window.location.origin.replace(':3000', '').replace(':5173', '');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      projectsApi.getProject(id),
      analyticsApi.getSummary(id),
      analyticsApi.getDurationTrend(id, { days: 30 }),
      analyticsApi.getStepBreakdown(id, 7),
      pipelinesApi.getRuns(id, { limit: 10 }),
    ])
      .then(([proj, sum, trend, steps, runsRes]) => {
        setProject(proj.data.data);
        setSummary(sum.data);
        setDurationTrend(trend.data.data || []);
        setStepBreakdown(steps.data.data || []);
        setRuns(runsRes.data.data || []);
        setSettings({
          hourly_rate: proj.data.data.hourly_rate,
          team_size: proj.data.data.team_size,
        });
        if (proj.data.data.report_enabled && proj.data.data.report_slug) {
          setReportUrl(`${baseUrl}/report/${proj.data.data.report_slug}`);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (tab === 'Flaky Tests') {
      analyticsApi.getFlakyTests(id).then((r) => setFlakyTests(r.data.data || []));
    } else if (tab === 'Cost Report') {
      analyticsApi.getCost(id).then((r) => setCost(r.data));
    } else if (tab === 'Failure Analysis') {
      analyticsApi.getFailureAnalysis(id).then((r) => setFailureAnalysis(r.data));
    }
  }, [tab, id]);

  const saveSettings = async () => {
    setSaving(true);
    try {
      const { data } = await projectsApi.updateProject(id, settings);
      setProject(data.data);
    } finally {
      setSaving(false);
    }
  };

  const enableReport = async () => {
    const { data } = await reportsApi.enableReport(id);
    setReportUrl(data.url);
    setProject((p) => ({ ...p, report_enabled: true, report_slug: data.slug }));
  };

  const disableReport = async () => {
    await reportsApi.disableReport(id);
    setReportUrl('');
    setProject((p) => ({ ...p, report_enabled: false }));
  };

  const webhookUrl = project
    ? `${baseUrl}/webhooks/${project.provider}/${project.webhook_token}`
    : '';

  const weeklySuccessData = durationTrend.reduce((acc, d) => {
    const week = new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const existing = acc.find((w) => w.week === week);
    if (existing) {
      existing.success += d.run_count;
    } else {
      acc.push({ week, success: d.run_count, failed: Math.round(d.run_count * (1 - (summary?.success_rate || 78) / 100)) });
    }
    return acc;
  }, []);

  if (loading) {
    return <div><div className="skeleton" style={{ height: '40px', marginBottom: '2rem' }} /><div className="grid-4">{[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: '100px' }} />)}</div></div>;
  }

  if (!project) return <div>Project not found</div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1>{project.name}</h1>
          <Badge label={project.provider} variant={project.provider} />
        </div>
        {project.repo_url && (
          <p><a href={project.repo_url} target="_blank" rel="noreferrer">{project.repo_url}</a></p>
        )}
      </div>

      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard label="Total Runs (30d)" value={summary?.total_runs ?? '—'} loading={false} />
        <StatCard label="Success Rate" value={`${summary?.success_rate ?? 0}%`} loading={false} />
        <StatCard label="CI Cost MTD" value={`$${summary?.total_cost_mtd?.toFixed(0) ?? 0}`} loading={false} />
        <StatCard label="Flaky Tests" value={summary?.flaky_test_count ?? 0} loading={false} />
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Overview' && (
        <>
          <PipelineDurationChart data={durationTrend} loading={false} />
          <div className="grid-2">
            <SuccessRateChart data={weeklySuccessData} loading={false} />
            <StepWaterfallChart data={stepBreakdown} loading={false} />
          </div>
          <div className="chart-card">
            <h3>Recent Runs</h3>
            <Table
              columns={[
                { key: 'branch', label: 'Branch' },
                { key: 'status', label: 'Status', render: (r) => <Badge label={r.status} variant={r.status === 'success' ? 'success' : r.status === 'failed' ? 'failed' : 'running'} /> },
                { key: 'duration_secs', label: 'Duration', render: (r) => r.duration_secs ? `${r.duration_secs}s` : '—' },
                { key: 'triggered_by', label: 'By' },
                { key: 'started_at', label: 'Started', render: (r) => r.started_at ? new Date(r.started_at).toLocaleString() : '—' },
                { key: 'commit_sha', label: 'Commit', render: (r) => r.commit_sha?.slice(0, 7) || '—' },
              ]}
              rows={runs}
              emptyMessage="No pipeline runs yet. Connect your webhook to start receiving data."
            />
          </div>
        </>
      )}

      {tab === 'Flaky Tests' && (
        flakyTests.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No flaky tests detected in the last 30 days.</p>
        ) : (
          <Table
            columns={[
              { key: 'test_name', label: 'Test', render: (r) => <code style={{ fontSize: '0.8rem' }}>{r.test_name}</code> },
              { key: 'suite', label: 'Suite' },
              { key: 'flake_rate', label: 'Flake Rate', render: (r) => (
                <div style={{ minWidth: 120 }}>
                  <div style={{ fontSize: '0.8rem', marginBottom: 4 }}>{r.flake_rate}%</div>
                  <div className="flake-bar"><div className="flake-bar-fill" style={{ width: `${r.flake_rate}%` }} /></div>
                </div>
              )},
              { key: 'severity', label: 'Severity', render: (r) => <Badge label={r.severity} variant={r.severity} /> },
              { key: 'total_runs', label: 'Runs' },
              { key: 'confidence', label: 'Confidence', render: (r) => `${r.confidence}%` },
              { key: 'last_seen', label: 'Last Seen', render: (r) => new Date(r.last_seen).toLocaleDateString() },
            ]}
            rows={flakyTests}
          />
        )
      )}

      {tab === 'Cost Report' && cost && (
        <>
          <div style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.1))',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '2rem',
            marginBottom: '1.5rem',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
              You've spent on slow CI this month
            </div>
            <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--accent2)' }}>
              ${cost.total_cost_mtd?.toFixed(2)}
            </div>
            <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              If CI ran at peak speed (P10 = {cost.baseline_duration}s), you'd save{' '}
              <strong style={{ color: 'var(--green)' }}>${cost.projected_annual?.toFixed(0)}/year</strong>
            </div>
          </div>
          <CostTrendChart data={cost.weekly_trend} loading={false} />
          <div className="chart-card">
            <h3>Cost by Step</h3>
            {cost.cost_by_step?.length > 0 ? (
              <Table
                columns={[
                  { key: 'step_name', label: 'Step' },
                  { key: 'wasted_secs', label: 'Wasted Time', render: (r) => `${Math.round(r.wasted_secs / 60)}m` },
                  { key: 'cost', label: 'Cost', render: (r) => `$${r.cost?.toFixed(2)}` },
                ]}
                rows={cost.cost_by_step}
              />
            ) : <p style={{ color: 'var(--text-muted)' }}>No step cost data yet.</p>}
          </div>
        </>
      )}

      {tab === 'Failure Analysis' && failureAnalysis && (
        <div className="grid-2">
          <div className="chart-card">
            <h3>Failures by Branch</h3>
            <Table
              columns={[
                { key: 'branch', label: 'Branch' },
                { key: 'failures', label: 'Failures' },
                { key: 'total', label: 'Total' },
                { key: 'rate', label: 'Rate', render: (r) => `${r.rate}%` },
              ]}
              rows={failureAnalysis.by_branch}
            />
          </div>
          <div className="chart-card">
            <h3>Failures by Step</h3>
            <Table
              columns={[
                { key: 'step', label: 'Step' },
                { key: 'failures', label: 'Failures' },
                { key: 'rate', label: 'Rate', render: (r) => `${r.rate}%` },
              ]}
              rows={failureAnalysis.by_step}
            />
          </div>
          <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
            <h3>Failures by Time of Day</h3>
            <div className="heatmap">
              {Array.from({ length: 24 }, (_, hour) => {
                const cell = failureAnalysis.by_hour?.find((h) => h.hour_of_day === hour);
                const rate = cell?.rate || 0;
                const intensity = Math.min(rate / 50, 1);
                return (
                  <div
                    key={hour}
                    className="heatmap-cell"
                    title={`${hour}:00 — ${rate}% failure rate`}
                    style={{ background: `rgba(239,68,68,${intensity * 0.8})` }}
                  >
                    {hour}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
            <h3>Recent Failures</h3>
            <Table
              columns={[
                { key: 'branch', label: 'Branch' },
                { key: 'commit_sha', label: 'Commit', render: (r) => r.commit_sha?.slice(0, 7) },
                { key: 'step_that_failed', label: 'Failed Step' },
                { key: 'started_at', label: 'When', render: (r) => new Date(r.started_at).toLocaleString() },
              ]}
              rows={failureAnalysis.recent_failures}
            />
          </div>
        </div>
      )}

      {tab === 'Settings' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="chart-card" style={{ marginBottom: '1rem' }}>
            <h3>Cost Settings</h3>
            <div className="form-group">
              <label>Hourly Rate (USD)</label>
              <input type="number" value={settings.hourly_rate} onChange={(e) => setSettings({ ...settings, hourly_rate: parseFloat(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Team Size</label>
              <input type="number" value={settings.team_size} onChange={(e) => setSettings({ ...settings, team_size: parseInt(e.target.value, 10) })} />
            </div>
            <Button onClick={saveSettings} loading={saving}>Save Settings</Button>
          </div>

          <div className="chart-card" style={{ marginBottom: '1rem' }}>
            <h3>Webhook</h3>
            <div className="form-group">
              <label>Webhook URL</label>
              <div className="copy-field">
                <input readOnly value={webhookUrl} />
                <CopyButton text={webhookUrl} />
              </div>
            </div>
            <div className="form-group">
              <label>Webhook Secret</label>
              <div className="copy-field">
                <input readOnly value={project.webhook_secret} type="password" />
                <CopyButton text={project.webhook_secret} />
              </div>
            </div>
          </div>

          <div className="chart-card">
            <h3>Public Report</h3>
            {project.report_enabled ? (
              <>
                <div className="copy-field" style={{ marginBottom: '1rem' }}>
                  <input readOnly value={reportUrl} />
                  <CopyButton text={reportUrl} />
                </div>
                <Button variant="danger" onClick={disableReport}>Disable Public Report</Button>
              </>
            ) : (
              <Button onClick={enableReport}>Enable Public Report</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
