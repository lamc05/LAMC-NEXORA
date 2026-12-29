import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'LAMC NEXORA',
    template: '%s · LAMC NEXORA',
  },
  description:
    'LAMC NEXORA is one collaborative, AI-powered ecosystem for creators and developers: social, AI agents, coding projects, ideas, portfolios and teams.',
  applicationName: 'LAMC NEXORA',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#05060c',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
