import { isDiseaseKey, type DiseaseKey } from './disease.js';

export type TherapySlot = 'Mattina' | 'Pranzo' | 'Sera' | 'Notte';

export const THERAPY_SLOTS: TherapySlot[] = ['Mattina', 'Pranzo', 'Sera', 'Notte'];

export type TherapyEntry = {
  id: string;
  nome: string;
  slot: TherapySlot;
  ora: string;
  giorniScorta: number;
  note: string;
  scadenza: string;
  ultimaConferma: string | null;
};

export type Profile = {
  nome: string;
  cognome: string;
  codiceFiscale: string;
  cap: string;
  citta: string;
  regione: string;
  patologia: DiseaseKey;
  email: string;
  telefono: string;
  centroNome: string;
  centroRegione: string;
  centroEmail: string;
  studioEudract: string;
  studioTitolo: string;
};

export type PecDraft = {
  oggetto: string;
  corpo: string;
  allegati: {
    documento: boolean;
    tessera: boolean;
    referto: boolean;
  };
};

const STORAGE_KEY = 'newpath:utente';

export function todayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function defaultProfile(): Profile {
  return {
    nome: '',
    cognome: '',
    codiceFiscale: '',
    cap: '',
    citta: 'Roma',
    regione: 'Lazio',
    patologia: 'diabete',
    email: '',
    telefono: '',
    centroNome: '',
    centroRegione: '',
    centroEmail: '',
    studioEudract: '',
    studioTitolo: ''
  };
}

function defaultPec(): PecDraft {
  return {
    oggetto: 'Richiesta informazioni su sperimentazione clinica',
    corpo: '',
    allegati: { documento: false, tessera: false, referto: false }
  };
}

class UserState {
  profile = $state<Profile>(defaultProfile());
  therapies = $state<TherapyEntry[]>([]);
  pec = $state<PecDraft>(defaultPec());
  hydrated = $state(false);

  hydrate() {
    if (typeof window === 'undefined' || this.hydrated) return;

    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as {
        profile?: Partial<Profile>;
        therapies?: TherapyEntry[];
        pec?: Partial<PecDraft>;
      } | null;

      if (stored?.profile) {
        this.profile = { ...defaultProfile(), ...stored.profile };
        if (!isDiseaseKey(this.profile.patologia)) this.profile.patologia = 'diabete';
      }

      if (Array.isArray(stored?.therapies)) {
        this.therapies = stored.therapies.filter(
          (entry): entry is TherapyEntry =>
            Boolean(entry && typeof entry.id === 'string' && typeof entry.nome === 'string')
        );
      }

      if (stored?.pec) {
        this.pec = {
          ...defaultPec(),
          ...stored.pec,
          allegati: { ...defaultPec().allegati, ...(stored.pec.allegati ?? {}) }
        };
      }
    } catch {
      // Un localStorage non disponibile non deve bloccare l'app.
    }

    this.hydrated = true;
  }

  persist() {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile: this.profile,
          therapies: this.therapies,
          pec: this.pec
        })
      );
    } catch {
      // Modalità privata: i dati restano solo in memoria.
    }
  }

  addTherapy(entry: Omit<TherapyEntry, 'id' | 'ultimaConferma'>) {
    this.therapies.push({
      ...entry,
      id: crypto.randomUUID(),
      ultimaConferma: null
    });
  }

  removeTherapy(id: string) {
    this.therapies = this.therapies.filter((entry) => entry.id !== id);
  }

  toggleDone(id: string) {
    const entry = this.therapies.find((item) => item.id === id);
    if (!entry) return;
    entry.ultimaConferma = entry.ultimaConferma === todayKey() ? null : todayKey();
  }

  setCenter(centro: { nome: string; regione: string; email: string; eudract: string; titolo: string }) {
    this.profile.centroNome = centro.nome;
    this.profile.centroRegione = centro.regione;
    this.profile.centroEmail = centro.email;
    this.profile.studioEudract = centro.eudract;
    this.profile.studioTitolo = centro.titolo;
  }
}

export const user = new UserState();
