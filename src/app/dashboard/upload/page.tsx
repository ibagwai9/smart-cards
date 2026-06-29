'use client';
import { useRef, useState } from 'react';
import { Button, Card, Table, Upload, message, Typography, Space, Tag, Avatar, Tooltip, Modal, Form, Input, Radio } from 'antd';
import { FileExcelOutlined, PictureOutlined, UserOutlined, DownloadOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { useSession } from 'next-auth/react';
import dynamic from 'next/dynamic';

const ProfessionalPreview = dynamic(() => import('@/components/ProfessionalPreview'), { ssr: false });

const { Text } = Typography;

export interface Member {
  id: string; name: string; role?: string; department?: string; photo?: string;
}

const TC = {
  id: 'modern-blue', name: 'Modern', style: 'modern' as const,
  primaryColor: '#1677ff', secondaryColor: '#0958d9',
  textColor: '#1a1a1a', backgroundColor: '#ffffff',
  borderRadius: 12, layout: 'vertical' as const,
  orientation: 'portrait' as const, photoShape: 'rectangle' as const, cardTitle: 'ID CARD',
};

const pick = (row: any, ...keys: string[]) =>
  keys.map(k => row[k] || row[k.toLowerCase()] || row[k.toUpperCase()] || '').find(Boolean) || '';

export default function UploadPage() {
  const { data: session } = useSession();
  const user = session?.user as any;
  const [members, setMembers] = useState<Member[]>([]);
  const [preview, setPreview] = useState<Member | null>(null);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualType, setManualType] = useState<'single' | 'bulk'>('single');
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front');
  const [form] = Form.useForm();
  const photoMap = useRef<Record<string, string>>({});

  const handleExcel = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const wb = XLSX.read(e.target?.result, { type: 'binary' });
      const rows: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      if (!rows.length) { message.error('Empty spreadsheet'); return; }
      const parsed: Member[] = rows.map((r, i) => ({
        id: pick(r, 'ID', 'id', 'Admission No', 'Employee ID') || `MBR${String(i + 1).padStart(4, '0')}`,
        name: pick(r, 'Name', 'name', 'Full Name', 'Student Name'),
        role: pick(r, 'Role', 'role', 'Position', 'Class'),
        department: pick(r, 'Department', 'department', 'Section'),
      })).filter(m => m.name).map(m => ({
        ...m,
        photo: photoMap.current[m.id.toLowerCase()] || photoMap.current[m.name.toLowerCase()] || '',
      }));
      setMembers(prev => [...prev, ...parsed]);
      message.success(`Imported ${parsed.length} records`);
    };
    reader.readAsBinaryString(file);
    return false;
  };

  const handlePhotos = (files: File[]) => {
    let matched = 0;
    Promise.all(files.map(f => new Promise<void>(res => {
      const stem = f.name.replace(/\.[^.]+$/, '').toLowerCase();
      const reader = new FileReader();
      reader.onload = (e) => { photoMap.current[stem] = e.target?.result as string; res(); };
      reader.readAsDataURL(f);
    }))).then(() => {
      setMembers(prev => prev.map(m => {
        const photo = photoMap.current[m.id.toLowerCase()] || photoMap.current[m.name.toLowerCase()];
        if (photo) matched++;
        return { ...m, photo: photo || m.photo };
      }));
      message.success(`${files.length} photos loaded, ${matched} matched`);
    });
  };

  const handleManualAdd = () => {
    form.validateFields().then(values => {
      if (manualType === 'single') {
        const newMember: Member = {
          id: values.id || `MBR${String(members.length + 1).padStart(4, '0')}`,
          name: values.name,
          role: values.role,
          department: values.department,
          photo: '',
        };
        setMembers(prev => [...prev, newMember]);
      } else {
        const names = (values.bulkNames as string).split('\n').map(n => n.trim()).filter(Boolean);
        const newMembers: Member[] = names.map((name, i) => ({
          id: `MBR${String(members.length + i + 1).padStart(4, '0')}`,
          name,
          role: values.role,
          department: values.department,
          photo: '',
        }));
        setMembers(prev => [...prev, ...newMembers]);
      }
      setManualModalOpen(false);
      form.resetFields();
    });
  };

  const addSamples = () => {
    const samples: Member[] = [
      { id: 'SMP001', name: 'John Doe', role: 'Student', department: 'Science' },
      { id: 'SMP002', name: 'Jane Smith', role: 'Teacher', department: 'Arts' },
      { id: 'SMP003', name: 'Alice Johnson', role: 'Staff', department: 'Admin' },
      { id: 'SMP004', name: 'Michael Brown', role: 'Student', department: 'Commerce' },
      { id: 'SMP005', name: 'Emily Davis', role: 'Student', department: 'Science' },
    ];
    const empty: Member[] = Array.from({ length: 5 }).map((_, i) => ({
      id: `EMPTY${String(members.length + i + 1).padStart(3, '0')}`,
      name: '____________________',
      role: '________________',
      department: '________________',
    }));
    setMembers(prev => [...prev, ...samples, ...empty]);
    message.success('Added 5 samples and 5 empty slots');
  };

  const clearMembers = () => {
    setMembers([]);
    photoMap.current = {};
    message.info('Cleared all records');
  };

  const [saving, setSaving] = useState(false);

  const saveToDatabase = async () => {
    if (!members.length) return;
    setSaving(true);
    try {
      const res = await fetch('/api/members/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ members: members.map(m => ({
          name: m.name,
          role: m.role,
          department: m.department,
          photoUrl: m.photo,
        })) }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      message.success(`Saved ${members.length} members to database`);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: 'Photo', width: 56,
      render: (_: any, m: Member) => (
        <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const url = e.target?.result as string;
            photoMap.current[m.id.toLowerCase()] = url;
            setMembers(prev => prev.map(p => p.id === m.id ? { ...p, photo: url } : p));
          };
          reader.readAsDataURL(file);
          return false;
        }}>
          <Tooltip title="Click to upload photo">
            <Avatar src={m.photo} icon={<UserOutlined />} style={{ cursor: 'pointer', border: m.photo ? '2px solid #52c41a' : '2px dashed #d9d9d9' }} />
          </Tooltip>
        </Upload>
      ),
    },
    { title: 'ID', dataIndex: 'id', width: 120, ellipsis: true },
    { title: 'Name', dataIndex: 'name', ellipsis: true },
    { title: 'Role / Class', ellipsis: true, render: (_: any, m: Member) => [m.role, m.department].filter(Boolean).join(' · ') || '—' },
    { title: 'Status', width: 120, render: (_: any, m: Member) => m.photo ? (
      <Tag color="success">Photo ✓</Tag>
    ) : (
      <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const url = e.target?.result as string;
          photoMap.current[m.id.toLowerCase()] = url;
          setMembers(prev => prev.map(p => p.id === m.id ? { ...p, photo: url } : p));
        };
        reader.readAsDataURL(file);
        return false;
      }}>
        <Button size="small" type="link" icon={<PictureOutlined />}>Add Photo</Button>
      </Upload>
    ) },
    { title: '', width: 120, render: (_: any, m: Member) => (
      <Space>
        <Button size="small" type="link" onClick={() => setPreview(m)}>Preview</Button>
        <Button size="small" type="link" danger icon={<DeleteOutlined />} onClick={() => setMembers(prev => prev.filter(p => p.id !== m.id))} />
      </Space>
    ) },
  ];

  const withPhoto = members.filter(m => m.photo).length;

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Card size="small" title="① Import Team (Excel / CSV)" style={{ marginBottom: 12 }}
          extra={<Text type="secondary">Columns: ID, Name, Role, Department</Text>}>
          <Space wrap>
            <Upload accept=".xlsx,.xls,.csv" showUploadList={false} beforeUpload={handleExcel}>
              <Button icon={<FileExcelOutlined />} type="primary">Upload Excel / CSV</Button>
            </Upload>
            <Button icon={<PlusOutlined />} onClick={() => { setManualType('single'); setManualModalOpen(true); }}>Manual Add</Button>
            <Button icon={<PlusOutlined />} onClick={() => { setManualType('bulk'); setManualModalOpen(true); }}>Bulk Add Names</Button>
            <Button onClick={addSamples}>Add Samples/Empty Slots</Button>
            <Button onClick={() => {
              const ws = XLSX.utils.aoa_to_sheet([['ID', 'Name', 'Role', 'Department'], ['EMP001', 'Jane Smith', 'Manager', 'HR']]);
              const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Team');
              XLSX.writeFile(wb, 'template.xlsx');
            }}>Download Template</Button>
          </Space>
        </Card>

        <Card size="small" title="② Upload Photos (bulk)" style={{ marginBottom: 12 }}
          extra={<Text type="secondary">Filename must match ID or Name</Text>}>
          <Upload accept="image/*" multiple showUploadList={false} beforeUpload={() => false}
            onChange={({ fileList }) => handlePhotos(fileList.map(f => f.originFileObj as File).filter(Boolean))}>
            <Button icon={<PictureOutlined />}>Select Photos</Button>
          </Upload>
          {members.length > 0 && <Text type="secondary" style={{ marginLeft: 12 }}>{withPhoto}/{members.length} matched</Text>}
        </Card>

        {members.length > 0 && (
          <Card size="small" title={`③ Members (${members.length})`}
            extra={
              <Space>
                <Button danger icon={<DeleteOutlined />} onClick={clearMembers}>Clear All</Button>
                <Button icon={<DownloadOutlined />} loading={saving} onClick={saveToDatabase}>Save to Database</Button>
              </Space>
            }>
            <Table dataSource={members} columns={columns} rowKey="id" size="small" pagination={{ pageSize: 20, size: 'small' }} scroll={{ x: true }} />
          </Card>
        )}
      </div>

      <div style={{ width: 330, flexShrink: 0 }}>
        <Card size="small" title="Preview" style={{ position: 'sticky', top: 24 }}
          extra={
            <Radio.Group size="small" value={previewSide} onChange={e => setPreviewSide(e.target.value)}>
              <Radio.Button value="front">Front</Radio.Button>
              <Radio.Button value="back">Back</Radio.Button>
            </Radio.Group>
          }>
          {(preview || members[0]) ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 8, background: '#f5f5f5', borderRadius: 8 }}>
              <div style={{ transform: 'scale(0.6)', transformOrigin: 'top center', height: 300, width: '100%', display: 'flex', justifyContent: 'center' }}>
                <ProfessionalPreview
                  cardData={{ studentName: (preview || members[0])!.name, studentId: (preview || members[0])!.id, class: [(preview || members[0])!.role, (preview || members[0])!.department].filter(Boolean).join(' · '), photo: (preview || members[0])!.photo || '', schoolName: user?.orgName || 'Organisation', schoolLogo: user?.orgLogo || '' }}
                  templateConfig={TC}
                  showBack={previewSide === 'back'}
                />
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
              <PictureOutlined style={{ fontSize: 32 }} />
              <div style={{ marginTop: 8 }}>Import data to preview</div>
            </div>
          )}
        </Card>
      </div>

      <Modal
        title={manualType === 'single' ? 'Add Member' : 'Bulk Add Names'}
        open={manualModalOpen}
        onOk={handleManualAdd}
        onCancel={() => setManualModalOpen(false)}
        okText="Add"
      >
        <Form form={form} layout="vertical">
          {manualType === 'single' ? (
            <>
              <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
                <Input placeholder="John Doe" />
              </Form.Item>
              <Form.Item name="id" label="ID / Admission No">
                <Input placeholder="Auto-generated if empty" />
              </Form.Item>
            </>
          ) : (
            <Form.Item name="bulkNames" label="Names (one per line)" rules={[{ required: true }]}>
              <Input.TextArea rows={10} placeholder="John Doe\nJane Smith\n..." />
            </Form.Item>
          )}
          <Space style={{ display: 'flex' }} align="baseline">
            <Form.Item name="role" label="Role / Class">
              <Input placeholder="e.g. Student" />
            </Form.Item>
            <Form.Item name="department" label="Department / Section">
              <Input placeholder="e.g. Science" />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
