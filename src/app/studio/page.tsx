'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button, Card, Col, Row, Table, Upload, message, Typography,
  Space, Tag, Avatar, Progress, Select, Tooltip, Badge, Divider,
} from 'antd';
import {
  UploadOutlined, DownloadOutlined, LogoutOutlined,
  UserOutlined, FileExcelOutlined, PictureOutlined, PrinterOutlined,
} from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { useAuth } from '@/lib/auth-context';
import dynamic from 'next/dynamic';

const ProfessionalPreview = dynamic(() => import('@/components/ProfessionalPreview'), { ssr: false });

const { Title, Text } = Typography;

export interface Member {
  id: string;          // unique key — matches photo filename stem
  name: string;
  role?: string;
  department?: string;
  photo?: string;      // data URL after photo matching
}

const DEFAULT_TC = {
  id: 'modern-blue', name: 'Modern', style: 'modern' as const,
  primaryColor: '#1677ff', secondaryColor: '#0958d9',
  textColor: '#1a1a1a', backgroundColor: '#ffffff',
  borderRadius: 12, layout: 'vertical' as const,
  orientation: 'portrait' as const, photoShape: 'rectangle' as const,
  cardTitle: 'ID CARD',
};

const PRINT_LAYOUTS = [
  { label: '2-up (CR80 front/back)', value: 'id-card-2up' },
  { label: '5+5 per A4', value: 'a4-5up' },
  { label: 'A4 Manual', value: 'a4-manual' },
];

export default function StudioPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [layout, setLayout] = useState<'id-card-2up' | 'a4-5up' | 'a4-manual'>('a4-5up');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewMember, setPreviewMember] = useState<Member | null>(null);
  const photoMapRef = useRef<Record<string, string>>({});  // stem → dataURL

  useEffect(() => { if (!user) router.replace('/login'); }, [user]);

  // ── Excel import ──────────────────────────────────────────────────────────
  const handleExcel = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const wb = XLSX.read(e.target?.result, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (!rows.length) { message.error('Empty spreadsheet'); return; }

      // Accept flexible column names
      const pick = (row: any, ...keys: string[]) =>
        keys.map(k => row[k] || row[k.toLowerCase()] || row[k.toUpperCase()] || '').find(Boolean) || '';

      const parsed: Member[] = rows.map((r, i) => ({
        id: pick(r, 'ID', 'id', 'Admission No', 'admission_no', 'Employee ID', 'employee_id') || `MBR${String(i+1).padStart(4,'0')}`,
        name: pick(r, 'Name', 'name', 'Full Name', 'full_name', 'Student Name', 'student_name'),
        role: pick(r, 'Role', 'role', 'Position', 'Class', 'class', 'class_name'),
        department: pick(r, 'Department', 'department', 'Section', 'section'),
      })).filter(m => m.name);

      // Re-match photos if already uploaded
      const matched = parsed.map(m => ({
        ...m,
        photo: photoMapRef.current[m.id.toLowerCase()] || photoMapRef.current[m.name.toLowerCase()] || '',
      }));
      setMembers(matched);
      setSelected(matched.map(m => m.id));
      message.success(`Imported ${matched.length} records`);
    };
    reader.readAsBinaryString(file);
    return false;
  };

  // ── Bulk photo upload ─────────────────────────────────────────────────────
  const handlePhotos = (fileList: File[]) => {
    let matched = 0;
    const promises = fileList.map(file => new Promise<void>(resolve => {
      const stem = file.name.replace(/\.[^.]+$/, '').toLowerCase();
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        photoMapRef.current[stem] = dataUrl;
        resolve();
      };
      reader.readAsDataURL(file);
    }));

    Promise.all(promises).then(() => {
      setMembers(prev => prev.map(m => {
        const photo = photoMapRef.current[m.id.toLowerCase()] || photoMapRef.current[m.name.toLowerCase()];
        if (photo) matched++;
        return { ...m, photo: photo || m.photo };
      }));
      message.success(`${fileList.length} photos loaded, ${matched} matched`);
    });
  };

  // ── PDF generation ────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    const targets = members.filter(m => selected.includes(m.id));
    if (!targets.length) { message.warning('Select at least one member'); return; }
    setGenerating(true); setProgress(0);
    try {
      const { saveAs } = await import('file-saver');
      const { generateBulkPDF } = await import('@/components/PDFRenderer');
      const cardsData = targets.map(m => ({
        studentName: m.name,
        studentId: m.id,
        class: [m.role, m.department].filter(Boolean).join(' · ') || '',
        photo: m.photo || '',
        schoolName: user?.orgName || 'Organisation',
        schoolLogo: user?.logo || '',
        schoolId: '', branchId: '',
      }));
      const blob = await generateBulkPDF(cardsData, DEFAULT_TC, { preset: layout }, setProgress);
      saveAs(blob, `ID_Cards_${new Date().toISOString().slice(0,10)}.pdf`);
      message.success(`Generated ${targets.length} ID cards`);
    } catch (err) {
      console.error(err);
      message.error('PDF generation failed');
    } finally {
      setGenerating(false); setProgress(0);
    }
  };

  const columns = [
    {
      title: 'Photo', width: 56,
      render: (_: any, m: Member) => (
        <Upload
          accept="image/*" showUploadList={false}
          beforeUpload={(file) => {
            const reader = new FileReader();
            reader.onload = (e) => {
              const url = e.target?.result as string;
              photoMapRef.current[m.id.toLowerCase()] = url;
              setMembers(prev => prev.map(p => p.id === m.id ? { ...p, photo: url } : p));
            };
            reader.readAsDataURL(file);
            return false;
          }}
        >
          <Tooltip title="Click to upload photo">
            <Avatar src={m.photo} icon={<UserOutlined />} style={{ cursor: 'pointer', border: m.photo ? '2px solid #52c41a' : '2px dashed #d9d9d9' }} />
          </Tooltip>
        </Upload>
      ),
    },
    { title: 'ID', dataIndex: 'id', key: 'id', width: 120, ellipsis: true },
    { title: 'Name', dataIndex: 'name', key: 'name', ellipsis: true },
    { title: 'Role / Class', dataIndex: 'role', key: 'role', ellipsis: true, render: (v: string, m: Member) => [v, m.department].filter(Boolean).join(' · ') || '—' },
    {
      title: 'Status', width: 80,
      render: (_: any, m: Member) => m.photo
        ? <Tag color="success">Photo ✓</Tag>
        : <Tag color="default">No photo</Tag>,
    },
    {
      title: '', width: 60,
      render: (_: any, m: Member) => (
        <Button size="small" type="link" onClick={() => setPreviewMember(m)}>Preview</Button>
      ),
    },
  ];

  const withPhoto = members.filter(m => m.photo).length;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      {/* Header */}
      <div style={{ background: '#fff', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}>
        <Space>
          <Title level={4} style={{ margin: 0 }}>🪪 SmartCard Studio</Title>
          {user && <Text type="secondary">— {user.orgName}</Text>}
        </Space>
        <Button icon={<LogoutOutlined />} onClick={() => { logout(); router.push('/login'); }}>Sign out</Button>
      </div>

      <div style={{ padding: 24 }}>
        <Row gutter={[16, 16]}>
          {/* Left: controls */}
          <Col xs={24} lg={16}>
            {/* Step 1: Import */}
            <Card size="small" title="① Import Team (Excel / CSV)" style={{ marginBottom: 16 }}
              extra={<Text type="secondary">Columns: ID, Name, Role, Department</Text>}
            >
              <Space wrap>
                <Upload accept=".xlsx,.xls,.csv" showUploadList={false} beforeUpload={handleExcel}>
                  <Button icon={<FileExcelOutlined />} type="primary">Upload Excel / CSV</Button>
                </Upload>
                <Button
                  onClick={() => {
                    const ws = XLSX.utils.aoa_to_sheet([['ID','Name','Role','Department'],['EMP001','Jane Smith','Manager','HR'],['EMP002','John Doe','Engineer','IT']]);
                    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Team');
                    XLSX.writeFile(wb, 'bulkid_template.xlsx');
                  }}
                >
                  Download Template
                </Button>
              </Space>
            </Card>

            {/* Step 2: Photos */}
            <Card size="small" title="② Upload Photos (bulk)" style={{ marginBottom: 16 }}
              extra={<Text type="secondary">Filename must match ID or Name</Text>}
            >
              <Upload
                accept="image/*" multiple showUploadList={false}
                beforeUpload={() => false}
                onChange={({ fileList }) => handlePhotos(fileList.map(f => f.originFileObj as File).filter(Boolean))}
              >
                <Button icon={<PictureOutlined />}>Select Photos</Button>
              </Upload>
              {members.length > 0 && (
                <Text type="secondary" style={{ marginLeft: 12 }}>
                  {withPhoto}/{members.length} matched
                </Text>
              )}
            </Card>

            {/* Step 3: Table */}
            {members.length > 0 && (
              <Card size="small" title={`③ Members (${members.length})`}
                extra={
                  <Space>
                    <Select value={layout} onChange={setLayout} options={PRINT_LAYOUTS} style={{ width: 200 }} size="small" />
                    <Button
                      type="primary" icon={<DownloadOutlined />}
                      loading={generating} onClick={handleGenerate}
                      disabled={!selected.length}
                    >
                      Generate PDF ({selected.length})
                    </Button>
                  </Space>
                }
              >
                {generating && <Progress percent={progress} size="small" style={{ marginBottom: 8 }} />}
                <Table
                  rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys as string[]) }}
                  dataSource={members} columns={columns} rowKey="id"
                  size="small" pagination={{ pageSize: 20, size: 'small' }}
                  scroll={{ x: true }}
                />
              </Card>
            )}
          </Col>

          {/* Right: preview */}
          <Col xs={24} lg={8}>
            <Card size="small" title="Preview" style={{ position: 'sticky', top: 24 }}>
              {(previewMember || members[0]) ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 8, background: '#f5f5f5', borderRadius: 8 }}>
                  <ProfessionalPreview
                    cardData={{
                      studentName: (previewMember || members[0])?.name || 'Sample',
                      studentId: (previewMember || members[0])?.id || 'ID001',
                      class: [(previewMember || members[0])?.role, (previewMember || members[0])?.department].filter(Boolean).join(' · '),
                      photo: (previewMember || members[0])?.photo || '',
                      schoolName: user?.orgName || 'Organisation',
                      schoolLogo: user?.logo || '',
                    }}
                    templateConfig={DEFAULT_TC}
                  />
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                  <PictureOutlined style={{ fontSize: 32 }} />
                  <div style={{ marginTop: 8 }}>Import data to preview</div>
                </div>
              )}
              {previewMember && (
                <Button size="small" type="link" block onClick={() => setPreviewMember(null)} style={{ marginTop: 8 }}>
                  Show first record
                </Button>
              )}
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}
