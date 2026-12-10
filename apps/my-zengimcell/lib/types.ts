export type Mode = 'musiqi' | 'seir' | 'assistent';
export type Voice = 'ai_female' | 'ai_male';
/** Language of the words the caller hears. The UI itself stays Azerbaijani. */
export type Lang = 'az' | 'ru' | 'tr';

export interface Subscriber {
  msisdn: string;
  subscribed: boolean;
  subscribedSince: string | null;
  createdAt: string;
}

export interface Tone {
  id: string;
  msisdn: string;
  title: string;
  /** Catalogue code (e.g. "7012") for catalogue tones; null for personal ZəngimCELL AI tones. */
  code: string | null;
  source: 'catalog' | 'ai';
  active: boolean;
  seed: number;
  mode?: Mode;
  lyrics?: string;
  fragmentStart?: number;
  priceAzn?: number;
  createdAt: string;
}

export type CreationStatus = 'draft' | 'lyrics' | 'generating' | 'ready' | 'failed' | 'connected';

export interface Creation {
  id: string;
  /** The number verified by OTP when the creation started. Connection is only allowed to this number. */
  msisdn: string;
  mode: Mode;
  inputs: Record<string, string>;
  lyrics: string;
  /** Who wrote the current lyrics: the AI writer or the offline template (AI off or failed). */
  lyricsSource?: 'ai' | 'template';
  voice: Voice;
  status: CreationStatus;
  variants: { id: string; seed: number; status: 'pending' | 'ready' | 'failed' }[];
  generationStartedAt?: number;
  connectedAt?: string;
  /** Set when the user deletes it. Kept, not removed, so billing and the monthly free count stay correct. */
  deletedAt?: string;
  /** The creation this one was copied from to be edited. */
  editedFrom?: string;
  /** 'pending' when the AI classifier returned medium risk: a person must approve before connection. */
  review?: 'pending' | 'approved';
  reviewReason?: string;
  createdAt: string;
}

export interface Charge {
  id: string;
  msisdn: string;
  creationId: string;
  amountAzn: number;
  idempotencyKey: string;
  createdAt: string;
}
