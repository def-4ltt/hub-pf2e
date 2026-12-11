import { Suspense } from 'react';
import { Criatura } from './Criatura';

export default function PaginaCriatura() {
  return (
    <Suspense fallback={null}>
      <Criatura />
    </Suspense>
  );
}
