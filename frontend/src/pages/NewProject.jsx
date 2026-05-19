import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as projectsApi from '../api/projects';
import Button from '../components/Shared/Button';

export default function NewProject() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('github');
  const [repoUrl, setRepoUrl] = useState('');
  const [hourlyRate, setHourlyRate] = useState(50);
  const [teamSize, setTeamSize] = useState(5);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await projectsApi.createProject({
        name,
        provider,
        repo_url: repoUrl || null,
        hourly_rate: hourlyRate,
        team_size: teamSize,
      });
      navigate(`/projects/${data.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '520px' }}>
      <div className="page-header">
        <h1>New Project</h1>
        <p>Connect a CI provider to start receiving pipeline data</p>
      </div>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Project Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="my-app" />
        </div>
        <div className="form-group">
          <label>CI Provider</label>
          <select value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="github">GitHub Actions</option>
            <option value="gitlab">GitLab CI</option>
            <option value="jenkins">Jenkins</option>
          </select>
        </div>
        <div className="form-group">
          <label>Repository URL (optional)</label>
          <input value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/org/repo" />
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Hourly Rate (USD)</label>
            <input type="number" value={hourlyRate} onChange={(e) => setHourlyRate(parseFloat(e.target.value))} />
          </div>
          <div className="form-group">
            <label>Team Size</label>
            <input type="number" value={teamSize} onChange={(e) => setTeamSize(parseInt(e.target.value, 10))} />
          </div>
        </div>
        <Button type="submit" loading={loading}>Create Project</Button>
      </form>
    </div>
  );
}
