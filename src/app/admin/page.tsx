import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isSuperAdmin) redirect('/dashboard');

  const [orgs, users] = await Promise.all([
    db.org.findMany({ include: { _count: { select: { users: true, jobs: true } } }, orderBy: { createdAt: 'desc' } }),
    db.user.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, name: true, email: true, role: true, isSuperAdmin: true, createdAt: true, org: { select: { name: true } } } }),
  ]);

  return (
    <div style={{ padding: 32, fontFamily: 'sans-serif' }}>
      <h1>🛡️ App Admin</h1>

      <h2>Organisations ({orgs.length})</h2>
      <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%', marginBottom: 32 }}>
        <thead><tr><th>Name</th><th>Plan</th><th>Users</th><th>Jobs</th><th>Created</th></tr></thead>
        <tbody>
          {orgs.map(o => (
            <tr key={o.id}>
              <td>{o.name}</td>
              <td>{o.plan}</td>
              <td>{o._count.users}</td>
              <td>{o._count.jobs}</td>
              <td>{o.createdAt.toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Users ({users.length})</h2>
      <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr><th>Name</th><th>Email</th><th>Org</th><th>Role</th><th>Superadmin</th><th>Created</th></tr></thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.org.name}</td>
              <td>{u.role}</td>
              <td>{u.isSuperAdmin ? '✅' : ''}</td>
              <td>{u.createdAt.toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
