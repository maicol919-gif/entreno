import { discomfortHeadline, readDiscomfort } from '../lib/discomfort'

export default function DiscomfortDetails({ reason }: { reason: string | null }) {
  const detail = readDiscomfort(reason)
  return <>
    <p>{discomfortHeadline(detail) || 'Molestia sin detalles.'}</p>
    {detail.adjustment && <p><strong>Ajuste anotado:</strong> {detail.adjustment}</p>}
  </>
}
