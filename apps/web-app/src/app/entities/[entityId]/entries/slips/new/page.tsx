'use client';

import { useParams, useRouter } from 'next/navigation';
import CreateSlipEntryPage from '@/components/entities/CreateSlipEntryPage';

export default function CreateSlipEntry() {
  const params = useParams();
  const router = useRouter();
  const entityId = params?.entityId as string;

  return (
    <CreateSlipEntryPage
      entityId={entityId}
      onBack={() => router.push(`/entities/${entityId}/entries`)}
    />
  );
}
