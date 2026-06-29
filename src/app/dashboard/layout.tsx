'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Layout, Menu, Avatar, Typography, Space, Button } from 'antd';
import {
  UploadOutlined, ThunderboltOutlined, HistoryOutlined,
  SettingOutlined, LogoutOutlined, IdcardOutlined,
} from '@ant-design/icons';

const { Sider, Content, Header } = Layout;
const { Text } = Typography;

const NAV = [
  { key: '/dashboard/upload',   icon: <UploadOutlined />,       label: 'Upload' },
  { key: '/dashboard/generate', icon: <ThunderboltOutlined />,  label: 'Generate' },
  { key: '/dashboard/history',  icon: <HistoryOutlined />,      label: 'History' },
  { key: '/dashboard/settings', icon: <SettingOutlined />,      label: 'Settings' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as any;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220} theme="dark" style={{ position: 'fixed', height: '100vh', left: 0, top: 0, zIndex: 100 }}>
        <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Space>
            <IdcardOutlined style={{ fontSize: 22, color: '#1677ff' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>SmartCard Studio</Text>
          </Space>
        </div>

        {user && (
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <Space>
              <Avatar size={32} style={{ background: '#1677ff' }}>{user.name?.[0]?.toUpperCase()}</Avatar>
              <div>
                <div style={{ color: '#fff', fontSize: 13, lineHeight: 1.2 }}>{user.name}</div>
                <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>{(user as any).orgName}</div>
              </div>
            </Space>
          </div>
        )}

        <Menu
          theme="dark" mode="inline"
          selectedKeys={[pathname]}
          items={NAV}
          onClick={({ key }) => router.push(key)}
          style={{ marginTop: 8, border: 'none' }}
        />

        <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, padding: '0 16px' }}>
          <Button
            icon={<LogoutOutlined />} block ghost size="small"
            onClick={() => signOut({ callbackUrl: '/login' })}
          >Sign out</Button>
        </div>
      </Sider>

      <Layout style={{ marginLeft: 220 }}>
        <Content style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
