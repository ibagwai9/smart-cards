'use client';
import { useEffect, useState } from 'react';
import { Button, Table, Tag, Typography, Space, Modal, Input, message, Tooltip } from 'antd';
import { PlusOutlined, CopyOutlined, UserOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

export default function MembersPage() {
  const [invites, setInvites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await fetch('/api/invites');
    setInvites(await res.json());
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() || undefined }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      message.success('Invite link created');
      setModalOpen(false);
      setEmail('');
      load();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/join/${token}`;
    navigator.clipboard.writeText(url);
    message.success('Link copied');
  };

  const columns = [
    {
      title: 'Member',
      render: (_: any, r: any) =>
        r.member ? (
          <Space>
            <UserOutlined />
            <span>{r.member.name}</span>
            <Text type="secondary" style={{ fontSize: 12 }}>{r.member.email}</Text>
          </Space>
        ) : (
          <Text type="secondary">Pending</Text>
        ),
    },
    {
      title: 'Email hint',
      dataIndex: 'email',
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: 'Status',
      render: (_: any, r: any) => {
        if (r.member) return <Tag color="green">Filled</Tag>;
        if (new Date(r.expiresAt) < new Date()) return <Tag color="red">Expired</Tag>;
        return <Tag color="blue">Pending</Tag>;
      },
    },
    {
      title: 'Expires',
      dataIndex: 'expiresAt',
      render: (v: string) => new Date(v).toLocaleDateString(),
    },
    {
      title: 'Action',
      render: (_: any, r: any) =>
        !r.member && new Date(r.expiresAt) >= new Date() ? (
          <Tooltip title="Copy invite link">
            <Button size="small" icon={<CopyOutlined />} onClick={() => copyLink(r.token)}>
              Copy link
            </Button>
          </Tooltip>
        ) : null,
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Members</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          Create Invite Link
        </Button>
      </div>

      <Table
        dataSource={invites}
        columns={columns}
        rowKey="id"
        loading={loading}
        size="small"
        pagination={{ pageSize: 20 }}
      />

      <Modal
        title="Create Invite Link"
        open={modalOpen}
        onOk={create}
        onCancel={() => setModalOpen(false)}
        confirmLoading={creating}
        okText="Create"
      >
        <p>Generate a link for an individual to fill in their details and photo.</p>
        <Input
          placeholder="Email (optional — pre-fills the form)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onPressEnter={create}
        />
      </Modal>
    </div>
  );
}
