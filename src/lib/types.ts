export type Stats = { km: number; checkins: number; corredores: number; hojeKm?: number; exemplo?: boolean };

export type Membro = {
  numero: number | null;
  nome: string;
  instagram: string;
  foto: string;
  funcao?: string;
  destaque?: string;
  desde?: string | number;
  km?: number;
};

export type AgendaRow = {
  data: string;
  hora?: string;
  titulo: string;
  local?: string;
  tipo?: string;
  link?: string;
  botao?: string;
  obs?: string;
};

export type AgendaItem = AgendaRow & { y: number; m: number; d: number; weekday: number };
