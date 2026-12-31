CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  login TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student','organizer','tutor','admin')),
  kind TEXT NOT NULL DEFAULT 'student',
  group_name TEXT NOT NULL DEFAULT '',
  university TEXT NOT NULL,
  telegram TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  settings_json TEXT NOT NULL DEFAULT '{}',
  face_photo_url TEXT NOT NULL DEFAULT '',
  face_descriptor_json TEXT NOT NULL DEFAULT '',
  face_enrolled_at TEXT NOT NULL DEFAULT '',
  requested_role TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  location TEXT NOT NULL,
  university TEXT NOT NULL,
  scope TEXT NOT NULL CHECK(scope IN ('internal','inter')),
  capacity INTEGER NOT NULL,
  order_needed INTEGER NOT NULL DEFAULT 0,
  team_enabled INTEGER NOT NULL DEFAULT 0,
  team_max_size INTEGER NOT NULL DEFAULT 4,
  target_groups TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  organizer TEXT NOT NULL,
  organizer_type TEXT NOT NULL,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK(status IN ('approved','pending','rejected')),
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS registrations (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  student_id TEXT NOT NULL,
  group_name TEXT NOT NULL DEFAULT '',
  university TEXT NOT NULL,
  participant_type TEXT NOT NULL DEFAULT 'Talaba',
  needs_document INTEGER NOT NULL DEFAULT 0,
  team_name TEXT NOT NULL DEFAULT '',
  team_members TEXT NOT NULL DEFAULT '',
  code TEXT UNIQUE NOT NULL,
  verify_code TEXT UNIQUE NOT NULL,
  attended INTEGER NOT NULL DEFAULT 0,
  checked_at TEXT,
  ai_verified INTEGER NOT NULL DEFAULT 0,
  ai_confidence INTEGER NOT NULL DEFAULT 0,
  ai_photo_url TEXT NOT NULL DEFAULT '',
  used_at TEXT,
  redeemed_by TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(event_id, user_id)
);

CREATE TABLE IF NOT EXISTS waitlist (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  needs_document INTEGER NOT NULL DEFAULT 0,
  team_name TEXT NOT NULL DEFAULT '',
  team_members TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(event_id, user_id)
);

CREATE TABLE IF NOT EXISTS orders (
  event_id TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  uploaded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  registration_id TEXT NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL,
  file_path TEXT NOT NULL,
  note TEXT NOT NULL,
  ai_verified INTEGER NOT NULL DEFAULT 0,
  ai_confidence INTEGER NOT NULL DEFAULT 0,
  source_photo_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_photos (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  uploader_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  uploader_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  faces_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS photo_faces (
  id TEXT PRIMARY KEY,
  photo_id TEXT NOT NULL REFERENCES event_photos(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  box_json TEXT NOT NULL,
  descriptor_json TEXT NOT NULL,
  matched_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  confidence INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unmatched' CHECK(status IN ('unmatched','ai_matched','confirmed','rejected')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_events (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY(user_id, event_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(event_id, user_id)
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '#events',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
