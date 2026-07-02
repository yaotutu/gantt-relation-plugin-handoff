import type { Metadata } from 'next';
import '../styles.css';

export const metadata: Metadata = {
  title: '甘特关系看板',
  description: '从飞书多维表格生成项目甘特关系图',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
