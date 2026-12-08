import type { Metadata, Viewport } from 'next';
import { PwaRegister } from '@/components/pwa-register';
import './globals.css';

export const metadata: Metadata = {
  title: 'รายรับรายจ่าย',
  description: 'จดรายรับรายจ่ายและดูสรุปรายเดือน',
  applicationName: 'รายรับรายจ่าย',
  icons: {
    icon: '/icons/icon.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'รายรับรายจ่าย',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#10b981',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
