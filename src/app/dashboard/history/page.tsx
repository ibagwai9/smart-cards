'use client';
import { useEffect, useState } from 'react';
import { Table, Tag, Button, Typography, message } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title } = Typography;

interface Job {
  id: string; status: string; cardCount: number; createdAt: string; pdfUrl?: string;
}

const STATUS_COLOR: Record<string, string> = {
  pending: 'default', processing: 'processing', done: 'success', failed: 'error',
};

export default function HistoryPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/jobs');
      if (!res.ok) throw new Error('Failed to load');
      setJobs(await res.json());
    } catch { message.error('Could not load history'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const download = async (jobId: string) => {
    const res = await fetch(`/api/jobs/${jobId}/download`);
    const { url } = await res.json();
    window.open(url, '_blank');
  };

  const columns = [
    { title: 'Job ID', dataIndex: 'id', width: 200, render: (v: string) => <code style={{ fontSize: 11 }}>{v}</code> },
    { title: 'Cards', dataIndex: 'cardCount', width: 80 },
    { title: 'Status', dataIndex: 'status', width: 110, render: (v: string) => <Tag color={STATUS_COLOR[v]}>{v}</Tag> },
    { title: 'Created', dataIndex: 'createdAt', render: (v: string) => new Date(v).toLocaleString() },
    {
      title: '', width: 100,
      render: (_: any, row: Job) => row.status === 'done' && row.pdfUrl
        ? <Button size="small" icon={<DownloadOutlined />} onClick={() => download(row.id)}>Download</Button>
        : null,
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Job History</Title>
        <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Refresh</Button>
      </div>
      <Table dataSource={jobs} columns={columns} rowKey="id" loading={loading} size="small" pagination={{ pageSize: 20 }} />
    </>
  );
}
