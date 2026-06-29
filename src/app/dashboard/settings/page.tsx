'use client';
import { useState } from 'react';
import { Card, Form, Input, Button, Upload, Avatar, message, Typography } from 'antd';
import { BankOutlined, UploadOutlined, SaveOutlined } from '@ant-design/icons';
import { useSession } from 'next-auth/react';

const { Title } = Typography;

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const user = session?.user as any;
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState(user?.orgLogo || '');

  const onFinish = async (values: { orgName: string }) => {
    setLoading(true);
    try {
      const res = await fetch('/api/org', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: values.orgName, logoUrl }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      await update({ orgName: values.orgName, orgLogo: logoUrl });
      message.success('Settings saved');
    } catch (e: any) {
      message.error(e.message);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 480 }}>
      <Title level={4}>Organisation Settings</Title>
      <Card size="small">
        <Form layout="vertical" onFinish={onFinish} initialValues={{ orgName: user?.orgName }} requiredMark={false}>
          <Form.Item label="Logo">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar size={64} src={logoUrl} icon={<BankOutlined />} />
              <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => {
                const reader = new FileReader();
                reader.onload = (e) => setLogoUrl(e.target?.result as string);
                reader.readAsDataURL(file);
                return false;
              }}>
                <Button icon={<UploadOutlined />} size="small">Change Logo</Button>
              </Upload>
            </div>
          </Form.Item>

          <Form.Item name="orgName" label="Organisation Name" rules={[{ required: true }]}>
            <Input prefix={<BankOutlined />} />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading}>Save Changes</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
