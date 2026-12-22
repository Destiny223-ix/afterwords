import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title:'AFTERWORDS — Every connection leaves a story', description:'Remember. Express. Reconnect. A thoughtful space for your stories, memories, letters, and meaningful connections.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
