'use client';
import { useEffect } from 'react';
import { reidratarTudo } from '@/estado/hidratacao';

export function ProvedorEstado({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void reidratarTudo();
  }, []);
  return <>{children}</>;
}
