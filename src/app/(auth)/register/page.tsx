'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Form, Input, Button, Card, Typography, message, Upload } from 'antd';
import { UserOutlined, LockOutlined, BankOutlined, MailOutlined, UploadOutlined } from '@ant-design/icons';
import Link from 'next/link';

const { Title, Text } = Typography;

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, logo: logoUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      message.success('Account created! Please sign in.');
      router.push('/login');
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#1677ff 0%,#0958d9 100%)' }}>
      <Card style={{ width: 400, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.18)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Title level={3} style={{ margin: 0 }}>🪪 SmartCard Studio</Title>
          <Text type="secondary">Create your organisation account</Text>
        </div>

        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item name="orgName" label="Organisation Name" rules={[{ required: true }]}>
            <Input prefix={<BankOutlined />} placeholder="e.g. Greenfield Academy" />
          </Form.Item>

          <Form.Item label="Organisation Logo (optional)">
            <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => {
              const reader = new FileReader();
              reader.onload = (e) => setLogoUrl(e.target?.result as string);
              reader.readAsDataURL(file);
              return false;
            }}>
              <Button icon={<UploadOutlined />} block>{logoUrl ? '✓ Logo uploaded' : 'Upload Logo'}</Button>
            </Upload>
          </Form.Item>

          <Form.Item name="name" label="Your Name" rules={[{ required: true }]}>
            <Input prefix={<UserOutlined />} placeholder="Full name" />
          </Form.Item>

          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input prefix={<MailOutlined />} placeholder="you@example.com" />
          </Form.Item>

          <Form.Item name="password" label="Password" rules={[{ required: true, min: 8 }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Min 8 characters" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 8 }}>
            <Button type="primary" htmlType="submit" block size="large" loading={loading}>Create Account</Button>
          </Form.Item>
        </Form>

        <Text type="secondary" style={{ display: 'block', textAlign: 'center', fontSize: 13 }}>
          Already have an account? <Link href="/login">Sign in</Link>
        </Text>
      </Card>
    </div>
  );
}
