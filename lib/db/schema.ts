export interface DatabaseSchema {
  auth_state: AuthStateTable;
  auth_session: AuthSessionTable;
  account: AccountTable;
  status: StatusTable;
  profile_sync: ProfileSyncTable;
  post_settings: PostSettingsTable;
  quote: QuoteTable;
}

// OAuth state kept between the sign-in redirect and the callback.
export interface AuthStateTable {
  key: string;
  state: string; // JSON
}

// Signed-in OAuth sessions, keyed by the account's DID.
export interface AuthSessionTable {
  key: string;
  session: string; // JSON
}

export interface AccountTable {
  did: string;
  handle: string;
  active: 0 | 1;
}

export interface StatusTable {
  uri: string;
  authorDid: string;
  status: string;
  createdAt: string;
  indexedAt: string;
  current: 0 | 1;
}

export interface ProfileSyncTable {
  did: string;
  enabled: 0 | 1;
  emoji: string | null;
}

export interface PostSettingsTable {
  did: string;
  postStatus: 0 | 1;
  includeQuote: 0 | 1;
  includeLink: 0 | 1;
}

export interface QuoteTable {
  text: string;
  author: string;
  addedAt: string;
}
