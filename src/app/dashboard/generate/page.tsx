'use client';
import { useEffect, useState, useRef } from 'react';
import {
  Card, Button, Typography, Space, message, Statistic, Row, Col,
  Tag, Table, Tooltip, Badge, Spin, Alert, Divider, ColorPicker,
} from 'antd';
import {
  ThunderboltOutlined, UploadOutlined, ExperimentOutlined,
  ReloadOutlined, CheckCircleOutlined, ClockCircleOutlined,
  CloseCircleOutlined, SyncOutlined, DownloadOutlined, EyeOutlined,
  CloudDownloadOutlined,
} from '@ant-design/icons';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import dynamic from 'next/dynamic';

const ProfessionalPreview = dynamic(() => import('@/components/ProfessionalPreview'), { ssr: false });

const { Title, Text } = Typography;

const TEMPLATE_PRESETS = [
  {
    id: 'modern-blue', name: 'Modern', style: 'modern' as const,
    primaryColor: '#1677ff', secondaryColor: '#0958d9',
    textColor: '#1a1a1a', backgroundColor: '#ffffff',
    borderRadius: 12, layout: 'vertical' as const,
    orientation: 'portrait' as const, photoShape: 'rectangle' as const, cardTitle: 'ID CARD',
  },
  {
    id: 'classic-navy', name: 'Classic', style: 'classic' as const,
    primaryColor: '#1a237e', secondaryColor: '#283593',
    textColor: '#1a1a1a', backgroundColor: '#ffffff',
    borderRadius: 8, layout: 'vertical' as const,
    orientation: 'portrait' as const, photoShape: 'rectangle' as const, cardTitle: 'IDENTIFICATION CARD',
  },
  {
    id: 'minimal-charcoal', name: 'Minimal', style: 'minimal' as const,
    primaryColor: '#37474f', secondaryColor: '#607d8b',
    textColor: '#263238', backgroundColor: '#fafafa',
    borderRadius: 4, layout: 'vertical' as const,
    orientation: 'portrait' as const, photoShape: 'circle' as const, cardTitle: 'ID',
  },
  {
    id: 'corporate-emerald', name: 'Corporate', style: 'corporate' as const,
    primaryColor: '#1b5e20', secondaryColor: '#2e7d32',
    textColor: '#1a1a1a', backgroundColor: '#ffffff',
    borderRadius: 6, layout: 'vertical' as const,
    orientation: 'portrait' as const, photoShape: 'rectangle' as const, cardTitle: 'STAFF ID',
  },
];

const LAYOUTS = [
  { value: 'a4-5up', label: '5+5 per A4', desc: '10 cards per sheet — 5 fronts, 5 backs. Best value for bulk.', recommended: true },
  { value: 'id-card-2up', label: 'CR80 2-up', desc: 'Individual CR80-sized pages. One front + one back per page.', recommended: false },
  { value: 'a4-manual', label: 'A4 Manual', desc: 'A4 pages with 2 cards side-by-side. Fronts and backs on separate pages.', recommended: false },
];

const JOB_STATUS_CONFIG: Record<string, { color: string; icon: React.ReactNode }> = {
  pending: { color: 'default', icon: <ClockCircleOutlined /> },
  processing: { color: 'processing', icon: <SyncOutlined spin /> },
  done: { color: 'success', icon: <CheckCircleOutlined /> },
  failed: { color: 'error', icon: <CloseCircleOutlined /> },
};

interface Job {
  id: string; status: string; cardCount: number; createdAt: string; pdfUrl?: string; errorMsg?: string;
}

interface TemplateConfig {
  id: string; name: string; style: 'modern' | 'classic' | 'minimal' | 'corporate';
  primaryColor: string; secondaryColor: string; textColor: string; backgroundColor: string;
  borderRadius: number; layout: 'vertical' | 'horizontal'; orientation: 'portrait' | 'landscape';
  photoShape: 'rectangle' | 'circle'; cardTitle: string;
}

export default function GeneratePage() {
  const { data: session } = useSession();
  const user = session?.user as any;
  const [template, setTemplate] = useState<TemplateConfig>(TEMPLATE_PRESETS[0]);
  const [layout, setLayout] = useState('a4-5up');
  const [loading, setLoading] = useState(false);
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadStats = async () => {
    try {
      const res = await fetch('/api/members/stats');
      if (res.ok) {
        const data = await res.json();
        setMemberCount(data.count);
      }
    } catch {}
  };

  const loadJobs = async () => {
    setJobsLoading(true);
    try {
      const res = await fetch('/api/jobs');
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setJobs(data);
      const hasActive = data.some((j: Job) => j.status === 'pending' || j.status === 'processing');
      if (hasActive && !intervalRef.current) {
        intervalRef.current = setInterval(loadJobs, 5000);
      } else if (!hasActive && intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    } catch { message.error('Could not load job history'); }
    finally { setJobsLoading(false); }
  };

  useEffect(() => {
    loadStats();
    loadJobs();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const pickPreset = (preset: typeof TEMPLATE_PRESETS[number]) => {
    setTemplate({ ...preset });
  };

  const dispatch = async (customMembers?: any[]) => {
    setLoading(true);
    try {
      const body: any = { layout, templateConfig: template };
      if (customMembers) body.members = customMembers;

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      message.success(`Job queued — ${data.id.slice(0, 8)}…`);
      loadJobs();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const generateSamples = () => {
    const samples = Array.from({ length: 10 }).map((_, i) => ({
      name: `Sample Member ${i + 1}`,
      role: 'Role',
      department: 'Department',
    }));
    dispatch(samples);
  };

  const [downloading, setDownloading] = useState(false);

  const handleDirectDownload = async () => {
    setDownloading(true);
    try {
      const statsRes = await fetch('/api/members/stats');
      const { count } = await statsRes.json();
      if (!count) { message.warning('No members to generate'); return; }

      const res = await fetch('/api/members/bulk/export');
      const members = await res.json();

      const { saveAs } = await import('file-saver');
      const { generateBulkPDF } = await import('@/components/PDFRenderer');

      const cards = members.map((m: any) => ({
        studentName: m.name,
        studentId: m.id,
        class: [m.role, m.department].filter(Boolean).join(' · '),
        photo: m.photoUrl || '',
        schoolName: user?.orgName || 'Organisation',
        schoolLogo: user?.orgLogo || '',
        schoolId: '', branchId: '',
      }));

      const blob = await generateBulkPDF(cards, template, { preset: layout as any });
      saveAs(blob, `ID_Cards_${new Date().toISOString().slice(0, 10)}.pdf`);
      message.success(`Downloaded ${count} ID cards`);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setDownloading(false);
    }
  };

  const downloadJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (!res.ok) throw new Error('Not ready');
      const { url } = await res.json();
      window.open(url, '_blank');
    } catch { message.error('Download not available yet'); }
  };

  const previewMember = {
    studentName: 'Jane Doe',
    studentId: 'ADM001',
    class: 'Student · Science',
    photo: '',
    schoolName: user?.orgName || 'Organisation',
    schoolLogo: user?.orgLogo || '',
  };

  const recentJobs = jobs.slice(0, 5);

  const jobColumns = [
    {
      title: 'Job', dataIndex: 'id', width: 100,
      render: (v: string) => <code style={{ fontSize: 11 }}>{v.slice(0, 8)}…</code>,
    },
    {
      title: 'Cards', dataIndex: 'cardCount', width: 60, align: 'center' as const,
    },
    {
      title: 'Status', dataIndex: 'status', width: 110,
      render: (v: string) => {
        const cfg = JOB_STATUS_CONFIG[v] || JOB_STATUS_CONFIG.pending;
        return <Tag color={cfg.color} icon={cfg.icon}>{v}</Tag>;
      },
    },
    {
      title: 'Created', dataIndex: 'createdAt', width: 140,
      render: (v: string) => {
        const d = new Date(v);
        const now = new Date();
        const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return d.toLocaleDateString();
      },
    },
    {
      title: '', width: 80,
      render: (_: any, row: Job) => row.status === 'done'
        ? <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadJob(row.id)}>PDF</Button>
        : row.status === 'failed'
          ? <Tooltip title={row.errorMsg || 'Unknown error'}><Tag color="error">Error</Tag></Tooltip>
          : null,
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>Generate ID Cards</Title>
        <Text type="secondary">Configure your card design, choose a layout, and queue high-quality PDF generation.</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="Card Design" size="small">
            <Text strong style={{ display: 'block', marginBottom: 12 }}>Template Style</Text>
            <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
              {TEMPLATE_PRESETS.map((p) => (
                <Col key={p.id} xs={12} sm={6}>
                  <div
                    onClick={() => pickPreset(p)}
                    style={{
                      padding: '12px 16px',
                      border: `2px solid ${template.id === p.id ? p.primaryColor : '#e8e8e8'}`,
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: p.backgroundColor,
                      transition: 'border-color 0.2s',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
                      <div style={{ width: 20, height: 20, borderRadius: 4, background: p.primaryColor }} />
                      <div style={{ width: 20, height: 20, borderRadius: 4, background: p.secondaryColor }} />
                    </div>
                    <Text strong style={{ display: 'block', fontSize: 13, color: p.textColor }}>{p.name}</Text>
                    <Text style={{ fontSize: 11, color: p.textColor }}>{p.cardTitle}</Text>
                  </div>
                </Col>
              ))}
            </Row>

            <Text strong style={{ display: 'block', marginBottom: 12 }}>Colors</Text>
            <Row gutter={[16, 12]} style={{ marginBottom: 20 }}>
              <Col span={12}>
                <Space>
                  <ColorPicker value={template.primaryColor} onChange={(c) => setTemplate({ ...template, primaryColor: c.toHexString() })} />
                  <Text style={{ fontSize: 13 }}>Primary</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space>
                  <ColorPicker value={template.secondaryColor} onChange={(c) => setTemplate({ ...template, secondaryColor: c.toHexString() })} />
                  <Text style={{ fontSize: 13 }}>Secondary</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space>
                  <ColorPicker value={template.textColor} onChange={(c) => setTemplate({ ...template, textColor: c.toHexString() })} />
                  <Text style={{ fontSize: 13 }}>Text</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space>
                  <ColorPicker value={template.backgroundColor} onChange={(c) => setTemplate({ ...template, backgroundColor: c.toHexString() })} />
                  <Text style={{ fontSize: 13 }}>Background</Text>
                </Space>
              </Col>
            </Row>

            <Text strong style={{ display: 'block', marginBottom: 12 }}>Print Layout</Text>
            <Row gutter={[12, 12]}>
              {LAYOUTS.map((l) => (
                <Col key={l.value} xs={24} sm={8}>
                  <div
                    onClick={() => setLayout(l.value)}
                    style={{
                      padding: '12px 16px',
                      border: `2px solid ${layout === l.value ? '#1677ff' : '#e8e8e8'}`,
                      borderRadius: 8,
                      cursor: 'pointer',
                      transition: 'border-color 0.2s',
                      background: layout === l.value ? '#f0f5ff' : '#fff',
                      position: 'relative',
                    }}
                  >
                    {l.recommended && (
                      <Badge.Ribbon text="Best" color="#1677ff" style={{ fontSize: 10, lineHeight: '18px', height: 20 }}>
                        <div />
                      </Badge.Ribbon>
                    )}
                    <div style={{ paddingTop: l.recommended ? 8 : 0 }}>
                      <Text strong style={{ fontSize: 13 }}>{l.label}</Text>
                      <Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 4 }}>{l.desc}</Text>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          </Card>

          <Card title="Generate" size="small" style={{ marginTop: 16 }}>
            <Row gutter={16} align="middle">
              <Col flex="auto">
                <Space direction="vertical" size={2}>
                  <Text>
                    <Statistic
                      value={memberCount ?? '—'}
                      suffix="members in database"
                      valueStyle={{ fontSize: 18 }}
                      style={{ display: 'inline-block' }}
                    />
                  </Text>
                  <Link href="/dashboard/upload">
                    <Button icon={<UploadOutlined />} size="small" type="link">Import / Manage Team</Button>
                  </Link>
                </Space>
              </Col>
              <Col>
                <Space>
                  <Button
                    icon={<ExperimentOutlined />}
                    loading={loading}
                    onClick={generateSamples}
                  >
                    Generate Samples
                  </Button>
                  <Button
                    icon={<CloudDownloadOutlined />}
                    size="large"
                    loading={downloading}
                    onClick={handleDirectDownload}
                    disabled={!memberCount}
                  >
                    Download PDF
                  </Button>
                  <Button
                    icon={<ThunderboltOutlined />}
                    size="large"
                    loading={loading}
                    onClick={() => dispatch()}
                    disabled={!memberCount}
                  >
                    Queue
                  </Button>
                </Space>
              </Col>
            </Row>

            {memberCount !== null && memberCount > 0 && (
              <Alert
                type="info"
                showIcon
                style={{ marginTop: 12, marginBottom: 0 }}
                message={
                  <Text style={{ fontSize: 13 }}>
                    Will generate <Text strong>{memberCount}</Text> card{memberCount !== 1 ? 's' : ''} using{' '}
                    <Text strong>{template.name}</Text> template with{' '}
                    <Text strong>{LAYOUTS.find(l => l.value === layout)?.label}</Text> layout.
                  </Text>
                }
              />
            )}
            {memberCount === 0 && (
              <Alert
                type="warning"
                showIcon
                style={{ marginTop: 12, marginBottom: 0 }}
                message={<Text style={{ fontSize: 13 }}>No members in database. <Link href="/dashboard/upload">Upload your team first</Link> or generate samples.</Text>}
              />
            )}
          </Card>

          <Card
            title="Recent Jobs"
            size="small"
            style={{ marginTop: 16 }}
            extra={
              <Button icon={<ReloadOutlined />} size="small" onClick={loadJobs} loading={jobsLoading}>Refresh</Button>
            }
          >
            {jobs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#999' }}>
                <ClockCircleOutlined style={{ fontSize: 24 }} />
                <div style={{ marginTop: 8 }}>No generation jobs yet. Queue one above.</div>
              </div>
            ) : (
              <Table
                dataSource={recentJobs}
                columns={jobColumns}
                rowKey="id"
                size="small"
                pagination={false}
                showHeader={false}
              />
            )}
            {jobs.length > 5 && (
              <div style={{ textAlign: 'center', marginTop: 8 }}>
                <Link href="/dashboard/history">
                  <Button type="link">View all {jobs.length} jobs →</Button>
                </Link>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <div style={{ position: 'sticky', top: 24 }}>
            <Card
              size="small"
              title={
                <Space>
                  <EyeOutlined />
                  <span>Preview</span>
                </Space>
              }
              extra={
                <Space size={4}>
                  <Button
                    size="small"
                    type={previewSide === 'front' ? 'primary' : 'default'}
                    onClick={() => setPreviewSide('front')}
                  >Front</Button>
                  <Button
                    size="small"
                    type={previewSide === 'back' ? 'primary' : 'default'}
                    onClick={() => setPreviewSide('back')}
                  >Back</Button>
                </Space>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                <div style={{
                  transform: 'scale(0.65)',
                  transformOrigin: 'top center',
                  height: template.orientation === 'landscape' ? 180 : 280,
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'center',
                }}>
                  <Spin spinning={false}>
                    <ProfessionalPreview
                      cardData={previewMember}
                      templateConfig={template}
                      showBack={previewSide === 'back'}
                    />
                  </Spin>
                </div>
              </div>
              <Divider style={{ margin: '12px 0' }} />
              <div style={{ fontSize: 12, color: '#666' }}>
                <Space direction="vertical" size={4}>
                  <Text style={{ fontSize: 12 }}>Style: <Text strong>{template.name}</Text></Text>
                  <Text style={{ fontSize: 12 }}>Layout: <Text strong>{LAYOUTS.find(l => l.value === layout)?.label}</Text></Text>
                  <Text style={{ fontSize: 12 }}>Cards per job: <Text strong>{memberCount ?? '—'}</Text></Text>
                </Space>
              </div>
            </Card>
          </div>
        </Col>
      </Row>
    </div>
  );
}
