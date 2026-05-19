import { Link } from 'react-router-dom';
import { useDashboard } from '../hooks/useAnalytics';
import { useProjects } from '../hooks/useProjects';
import StatCard from '../components/Cards/StatCard';
import ProjectCard from '../components/Cards/ProjectCard';
import FlakyTestCard from '../components/Cards/FlakyTestCard';
import PipelineDurationChart from '../components/Charts/PipelineDurationChart';
import Button from '../components/Shared/Button';
import EmptyState from '../components/Shared/EmptyState';
import * as analyticsApi from '../api/analytics';
import { useState, useEffect } from 'react';

export default function Dashboard() {
  const { data: dash, loading: dashLoading } = useDashboard();
  const { projects, loading: projectsLoading } = useProjects();
  const [topFlaky, setTopFlaky] = useState([]);
  const [flakyLoading, setFlakyLoading] = useState(true);

  useEffect(() => {
    if (!projects.length) { setFlakyLoading(false); return; }
    Promise.all(
      projects.slice(0, 3).map((p) =>
        analyticsApi.getFlakyTests(p.id, 30).then((r) =>
          (r.data.data || []).map((t) => ({ ...t, projectName: p.name, projectId: p.id }))
        )
      )
    )
      .then((results) => {
        const all = results.flat().sort((a, b) => b.flake_rate - a.flake_rate).slice(0, 5);
        setTopFlaky(all);
      })
      .finally(() => setFlakyLoading(false));
  }, [projects]);

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>CI/CD intelligence across all your projects</p>
      </div>

      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard label="Total Runs (30d)" value={dash?.total_runs ?? '—'} loading={dashLoading} sub="all projects" />
        <StatCard label="Success Rate" value={dash ? `${dash.success_rate}%` : '—'} loading={dashLoading} />
        <StatCard label="CI Cost MTD" value={dash ? `$${dash.total_cost_mtd?.toFixed(0)}` : '—'} loading={dashLoading} sub="developer wait time" />
        <StatCard label="Flaky Tests" value={dash?.flaky_test_count ?? '—'} loading={dashLoading} sub="detected" />
      </div>

      <PipelineDurationChart data={dash?.duration_trend} loading={dashLoading} />

      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Projects</h2>
          <Link to="/projects/new"><Button size="sm">+ New Project</Button></Link>
        </div>
        {projectsLoading ? (
          <div className="grid-2">
            {[1, 2].map((i) => <div key={i} className="skeleton" style={{ height: '120px' }} />)}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            message="Create a project and connect your CI webhook to start tracking."
            action={<Link to="/projects/new"><Button>Create Project</Button></Link>}
          />
        ) : (
          <div className="grid-2">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 style={{ marginBottom: '1rem' }}>Top Flaky Tests</h2>
        {flakyLoading ? (
          <div className="grid-2">
            {[1, 2].map((i) => <div key={i} className="skeleton" style={{ height: '100px' }} />)}
          </div>
        ) : topFlaky.length === 0 ? (
          <EmptyState title="No flaky tests detected" message="Flaky tests appear after multiple pipeline runs with mixed pass/fail results." />
        ) : (
          <div className="grid-2">
            {topFlaky.map((t, i) => (
              <FlakyTestCard key={`${t.projectId}-${t.test_name}-${i}`} test={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
