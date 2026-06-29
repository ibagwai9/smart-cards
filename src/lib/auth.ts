import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { db } from './db';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: { email: { type: 'email' }, password: { type: 'password' } },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        const user = await db.user.findUnique({
          where: { email: credentials.email },
          include: { org: true },
        });
        if (!user) return null;
        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;
        return { id: user.id, name: user.name, email: user.email, orgId: user.orgId, orgName: user.org.name, orgLogo: user.org.logoUrl, role: user.role, isSuperAdmin: user.isSuperAdmin };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) { token.orgId = (user as any).orgId; token.orgName = (user as any).orgName; token.orgLogo = (user as any).orgLogo; token.role = (user as any).role; token.isSuperAdmin = (user as any).isSuperAdmin; }
      return token;
    },
    session({ session, token }) {
      (session.user as any).orgId = token.orgId;
      (session.user as any).orgName = token.orgName;
      (session.user as any).orgLogo = token.orgLogo;
      (session.user as any).role = token.role;
      (session.user as any).isSuperAdmin = token.isSuperAdmin;
      return session;
    },
  },
};
