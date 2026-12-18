import { paginaLegada } from '@/lib/legacy';

// HTML do handoff (fora do Google). Ver src/lib/legacy.ts.
export const dynamic = 'force-static';

export function GET() {
  return paginaLegada('raspadinha.html');
}
