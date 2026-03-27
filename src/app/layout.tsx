import type { Metadata, Viewport } from 'next';
import { Inspector } from 'react-dev-inspector';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '哄哄模拟器 | 高情商沟通训练',
    template: '%s | 哄哄模拟器',
  },
  description:
    '在虚拟环境中练习高情商沟通，模拟情侣吵架场景，提升恋爱沟通技巧。',
  keywords: [
    '哄哄模拟器',
    '高情商沟通',
    '恋爱沟通',
    '情侣吵架',
    '哄人技巧',
    '情感管理',
    '沟通训练',
  ],
  authors: [{ name: 'Coze Code Team', url: 'https://code.coze.cn' }],
  generator: 'Coze Code',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="en">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        {children}
      </body>
    </html>
  );
}
