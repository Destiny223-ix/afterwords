import type Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'crypto';
import { AppError, settingsObject, timestamp } from './security';
import { selectedBackend } from './backend';
import { sqlitePath, sqliteUploadsPath } from './sqlite-path';

let connection: Database.Database | undefined;
function getDatabase(): Database.Database {
 if (connection) return connection;
 const backend = selectedBackend();
 if (backend === 'supabase') throw new AppError('SQLite is disabled while Supabase is selected.', 503);
 if (backend !== 'sqlite') throw new AppError('Invalid AFTERWORDS_DATA_BACKEND. Use sqlite or supabase.', 503);
 if (process.env.VERCEL_ENV === 'production' || process.env.CONTEXT === 'production') throw new AppError('SQLite is not supported on public serverless hosting. Configure Supabase before launch.', 503);
 const database = sqlitePath(), root = path.dirname(database);
 fs.mkdirSync(root, { recursive: true });
 fs.mkdirSync(sqliteUploadsPath(), { recursive: true });
 const Driver = require('better-sqlite3') as typeof import('better-sqlite3');
 const opened = new Driver(database);
 try { initializeSchema(opened); seed(opened); connection = opened; return opened; }
 catch (error) { opened.close(); throw error; }
}
const db = new Proxy({} as Database.Database, {get(_target, property) {const database = getDatabase(); const value = Reflect.get(database, property); return typeof value === 'function' ? value.bind(database) : value;}});
function initializeSchema(db: Database.Database) {
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY,email TEXT UNIQUE,username TEXT UNIQUE,name TEXT NOT NULL,bio TEXT DEFAULT '',avatar TEXT DEFAULT '',cover TEXT DEFAULT '',password TEXT,role TEXT DEFAULT 'member',is_demo INTEGER DEFAULT 0,area TEXT DEFAULT 'Port Harcourt',interests TEXT DEFAULT '[]',opt_in INTEGER DEFAULT 0,distance INTEGER DEFAULT 25,availability TEXT DEFAULT 'Weekends',settings TEXT DEFAULT '{}',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,body TEXT NOT NULL,category TEXT DEFAULT 'Memories',visibility TEXT DEFAULT 'public',format TEXT DEFAULT 'story',image TEXT DEFAULT '',video TEXT DEFAULT '',audio TEXT DEFAULT '',hashtags TEXT DEFAULT '',collection_id TEXT DEFAULT '',publication TEXT DEFAULT '',status TEXT DEFAULT 'published',scheduled_at TEXT DEFAULT '',anonymous INTEGER DEFAULT 0,consent INTEGER DEFAULT 0,demo INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS collections (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,description TEXT DEFAULT '',visibility TEXT DEFAULT 'private',cover TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS letters (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,body TEXT NOT NULL,recipient TEXT DEFAULT '',category TEXT DEFAULT 'Unsent Letter',visibility TEXT DEFAULT 'private',delivery_at TEXT DEFAULT '',status TEXT DEFAULT 'draft',image TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS chapters (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,partner TEXT DEFAULT '',relationship TEXT DEFAULT 'Friendship',visibility TEXT DEFAULT 'private',status TEXT DEFAULT 'draft',approved INTEGER DEFAULT 0,partner_approved INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS contributions (id TEXT PRIMARY KEY,chapter_id TEXT REFERENCES chapters(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,prompt TEXT,body TEXT,revealed INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS invitations (id TEXT PRIMARY KEY,token TEXT UNIQUE,chapter_id TEXT REFERENCES chapters(id) ON DELETE CASCADE,sender_id TEXT REFERENCES users(id) ON DELETE CASCADE,email TEXT DEFAULT '',recipient_id TEXT,expires TEXT,status TEXT DEFAULT 'pending',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS hangouts (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,description TEXT DEFAULT '',category TEXT DEFAULT 'Meet new friends',date TEXT,time TEXT DEFAULT '16:00',area TEXT DEFAULT 'Port Harcourt',venue TEXT DEFAULT '',capacity INTEGER DEFAULT 8,budget TEXT DEFAULT 'Free',image TEXT DEFAULT '/images/friends.jpg',visibility TEXT DEFAULT 'public',status TEXT DEFAULT 'upcoming',demo INTEGER DEFAULT 0,age_min INTEGER DEFAULT 18,instructions TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS join_requests (id TEXT PRIMARY KEY,hangout_id TEXT REFERENCES hangouts(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,status TEXT DEFAULT 'pending',created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(hangout_id,user_id));
CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY,hangout_id TEXT REFERENCES hangouts(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS follows (follower TEXT REFERENCES users(id) ON DELETE CASCADE,following TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(follower,following));
CREATE TABLE IF NOT EXISTS reactions (post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(post_id,user_id));
CREATE TABLE IF NOT EXISTS bookmarks (post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(post_id,user_id));
CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY,post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,parent_id TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,type TEXT,title TEXT NOT NULL,body TEXT DEFAULT '',read INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,target_type TEXT,target_id TEXT,reason TEXT,status TEXT DEFAULT 'pending',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS blocks (blocker TEXT REFERENCES users(id) ON DELETE CASCADE,blocked TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(blocker,blocked));
CREATE TABLE IF NOT EXISTS capsules (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,body TEXT,open_at TEXT NOT NULL,visibility TEXT DEFAULT 'private',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,filename TEXT,mime TEXT,size INTEGER,visibility TEXT DEFAULT 'private',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS access_grants (item_type TEXT,item_id TEXT,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(item_type,item_id,user_id));
CREATE TABLE IF NOT EXISTS publications (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,name TEXT,description TEXT,cover TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS subscriptions (publication_id TEXT REFERENCES publications(id) ON DELETE CASCADE,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(publication_id,user_id));
CREATE TABLE IF NOT EXISTS trusted_contacts (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,name TEXT,email TEXT,consent INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id); CREATE INDEX IF NOT EXISTS posts_visibility ON posts(visibility,status); CREATE INDEX IF NOT EXISTS requests_hangout ON join_requests(hangout_id); CREATE INDEX IF NOT EXISTS messages_hangout ON messages(hangout_id);
`);
}
export const id = () => randomBytes(12).toString('hex');
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export function passwordHash(password: string) { const salt = randomBytes(16).toString('hex'); return salt + ':' + scryptSync(password, salt, 64).toString('hex'); }
export function passwordCheck(password: string, stored: string) { const [salt, key] = stored.split(':'); if (!salt || !key) return false; const actual = scryptSync(password, salt, 64); return timingSafeEqual(actual, Buffer.from(key, 'hex')); }
const arrayValue = (value: unknown): string[] => { if (Array.isArray(value)) return value.filter(v => typeof v === 'string'); if (typeof value === 'string') try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter(v => typeof v === 'string') : []; } catch {} return []; };
export const sampleUser = (userId?: string) => !!userId && ['demo-ada','demo-daniel','demo-chioma','demo-tobi','demo-amara'].includes(userId);
export const demoWorkspace = (user: any) => !!user?.is_demo && !sampleUser(user.id);
export function profileVisibility(user: any) { const value = settingsObject(user?.settings).profileVisibility; return ['private','members','public'].includes(value) ? value : 'public'; }
export function publicUser(user: any) { if (!user) return null; const discovery = !!user.opt_in || sampleUser(user.id); return {id:user.id,name:user.name,username:user.username,bio:user.bio || '',avatar:user.avatar || '',cover:user.cover || '',email:'',role:'member',is_demo:user.is_demo ? 1 : 0,area:discovery ? user.area || '' : '',interests:discovery ? arrayValue(user.interests) : [],opt_in:discovery ? 1 : 0,distance:0,availability:'',settings:{},created_at:user.created_at}; }
export function ownUser(user: any) { if (!user) return null; const {password, ...safe} = user; return {...safe, interests:arrayValue(safe.interests), settings:settingsObject(safe.settings)}; }
export function session(token?: string) { if (!token) return null; return db.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>? AND u.role!='suspended'").get(hash(token), Date.now()) as any; }
export function createSession(userId: string) { const token = randomBytes(32).toString('hex'); db.prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)').run(hash(token),userId,Date.now()+30*86400000); return token; }
export function blocked(first?: string, second?: string) { return !!first && !!second && !!db.prepare('SELECT 1 FROM blocks WHERE (blocker=? AND blocked=?) OR (blocker=? AND blocked=?)').get(first,second,second,first); }
function ownerRecord(userId: string) { return db.prepare('SELECT * FROM users WHERE id=?').get(userId) as any; }
export function profileVisible(target: any, user: any) { if (!target) return false; if (target.id === user?.id) return true; if (blocked(user?.id,target.id) || target.role === 'suspended' || (demoWorkspace(target) && target.id !== user?.id)) return false; const visibility = profileVisibility(target); if (visibility === 'private') return false; if (visibility === 'members') return !!user; return true; }
export function visiblePost(post: any, user: any) { if (!post) return false; if (post.user_id === user?.id) return true; if (blocked(user?.id,post.user_id)) return false; const owner = ownerRecord(post.user_id); if (owner?.role === 'suspended' || demoWorkspace(owner)) return false; if (post.status !== 'published') return false; const scheduled = timestamp(post.scheduled_at); if (scheduled !== null && scheduled > Date.now()) return false; if (post.visibility === 'public') return true; if (post.visibility === 'members' && user) return true; if (post.visibility === 'invited' && user) return !!db.prepare('SELECT 1 FROM access_grants WHERE item_type=? AND item_id=? AND user_id=?').get('post',post.id,user.id); return false; }
export function canChat(hangout: any,user: any) { if (!user || !hangout) return false; if (hangout.user_id === user.id) return true; if (blocked(user.id,hangout.user_id)) return false; if (hangout.visibility === 'invited' && !db.prepare("SELECT 1 FROM access_grants WHERE item_type='hangout' AND item_id=? AND user_id=?").get(hangout.id,user.id)) return false; return !!db.prepare("SELECT 1 FROM join_requests WHERE hangout_id=? AND user_id=? AND status='approved'").get(hangout.id,user.id); }
export function notify(userId: string,type: string,title: string,body = '') { db.prepare('INSERT INTO notifications(id,user_id,type,title,body) VALUES(?,?,?,?,?)').run(id(),userId,type,title,body); }

export function chapterParticipant(chapter: any, user: any) { if (!chapter || !user) return false; if (chapter.user_id === user.id) return true; if (blocked(user.id,chapter.user_id)) return false; return !!db.prepare("SELECT 1 FROM invitations WHERE chapter_id=? AND recipient_id=? AND status='accepted'").get(chapter.id,user.id); }
export function chapterPublished(chapter: any) { return chapter?.visibility !== 'private' && chapter?.status === 'published' && !!chapter.approved && !!chapter.partner_approved; }
export function canReadChapter(chapter: any, user: any) { if (!chapter) return false; if (chapterParticipant(chapter,user)) return true; if (blocked(user?.id,chapter.user_id)) return false; const owner=ownerRecord(chapter.user_id); if (owner?.role==='suspended' || demoWorkspace(owner)) return false; if (!chapterPublished(chapter)) return false; if (chapter.visibility === 'public') return true; if (chapter.visibility === 'members') return !!user; return chapter.visibility === 'invited' && !!user && !!db.prepare("SELECT 1 FROM access_grants WHERE item_type='chapter' AND item_id=? AND user_id=?").get(chapter.id,user.id); }
export function projectChapter(chapter: any, user: any) { if (!chapter) return chapter; return chapterParticipant(chapter,user) ? chapter : {...chapter,user_id:'',partner:''}; }
export function projectContribution(contribution: any, chapter: any, user: any) { return chapterParticipant(chapter,user) ? contribution : {...contribution,user_id:''}; }

export function canReadLetter(letter: any, user: any) {
  if (!letter) return false;
  if (letter.user_id === user?.id) return true;
  if (blocked(user?.id,letter.user_id)) return false;
  const owner=ownerRecord(letter.user_id); if (owner?.role==='suspended' || demoWorkspace(owner)) return false;
  const due = timestamp(letter.delivery_at);
  if (due !== null && due > Date.now()) return false;
  if (letter.visibility === 'public' && letter.status === 'published') return true;
  if (!user || letter.visibility !== 'invited') return false;
  return !!db.prepare("SELECT 1 FROM access_grants WHERE item_type='letter' AND item_id=? AND user_id=?").get(letter.id,user.id);
}
export function projectLetter(letter: any, user: any) { if (!letter) return letter; if (letter.user_id === user?.id) return letter; return {...letter,recipient:'',user_id:letter.category === 'Anonymous Note' || letter.anonymous ? '' : letter.user_id}; }
export function listLetters(user: any) { return (db.prepare('SELECT * FROM letters ORDER BY created_at DESC').all() as any[]).filter(l => canReadLetter(l,user)).map(l => projectLetter(l,user)); }

export function collectionVisible(collection: any, user: any) { if (!collection) return false; if (collection.user_id === user?.id) return true; if (blocked(user?.id,collection.user_id)) return false; const owner = ownerRecord(collection.user_id); if (owner?.role === 'suspended' || demoWorkspace(owner)) return false; if (collection.visibility === 'public') return true; if (collection.visibility === 'members' && user) return true; return collection.visibility === 'invited' && !!user && !!db.prepare("SELECT 1 FROM access_grants WHERE item_type='collection' AND item_id=? AND user_id=?").get(collection.id,user.id); }
export function listCollections(user: any) { if (!user) return []; return (db.prepare('SELECT * FROM collections ORDER BY created_at DESC').all() as any[]).filter(c => collectionVisible(c,user)).map(c => ({...c,count:(db.prepare('SELECT * FROM posts WHERE collection_id=?').all(c.id) as any[]).filter(p => visiblePost(p,user)).length})); }
export function listChapters(user: any) { if (!user) return []; return (db.prepare('SELECT * FROM chapters ORDER BY created_at DESC').all() as any[]).filter(c => canReadChapter(c,user) && (c.user_id === user.id || !demoWorkspace(ownerRecord(c.user_id)))).map(c => projectChapter(c,user)); }
export function listCreators(user: any) { return (db.prepare("SELECT * FROM users WHERE id!=? AND ((is_demo=1 AND id IN ('demo-ada','demo-daniel','demo-chioma','demo-tobi','demo-amara')) OR (is_demo=0 AND opt_in=1))").all(user?.id || '') as any[]).filter(u => profileVisible(u,user) && !blocked(user?.id,u.id)).map(publicUser); }
export function listPublications(user: any) { return (db.prepare('SELECT p.*,u.name AS author,u.is_demo,u.role FROM publications p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC').all() as any[]).filter(p => p.user_id === user?.id || (p.role !== 'suspended' && !demoWorkspace({id:p.user_id,is_demo:p.is_demo}) && !blocked(user?.id,p.user_id))).map(p => { const {is_demo,role,...safe}=p; return safe; }); }
export function listInvitations(user: any) { if (!user) return []; return (db.prepare('SELECT i.*,c.title,c.user_id AS owner_id,u.name AS sender FROM invitations i JOIN chapters c ON c.id=i.chapter_id JOIN users u ON u.id=i.sender_id ORDER BY i.created_at DESC').all() as any[]).filter(i => i.sender_id === user.id || (i.recipient_id === user.id && !blocked(user.id,i.sender_id))).map(i => i.sender_id === user.id ? i : {...i,token:''}); }
export function listRequests(user: any) { if (!user) return []; return db.prepare('SELECT j.*,h.title,h.date,u.name,u.avatar FROM join_requests j JOIN hangouts h ON h.id=j.hangout_id JOIN users u ON u.id=j.user_id WHERE j.user_id=? OR h.user_id=? ORDER BY j.created_at DESC').all(user.id,user.id); }
export function listCapsules(user: any) { if (!user) return []; return (db.prepare('SELECT * FROM capsules ORDER BY open_at ASC').all() as any[]).filter(c => { if (c.user_id === user.id) return true; if (blocked(user.id,c.user_id)) return false; const owner=ownerRecord(c.user_id); if (owner?.role==='suspended' || demoWorkspace(owner)) return false; const open = timestamp(c.open_at); if (open === null || open > Date.now()) return false; if (c.visibility === 'public' || c.visibility === 'members') return true; return c.visibility === 'invited' && !!db.prepare("SELECT 1 FROM access_grants WHERE item_type='capsule' AND item_id=? AND user_id=?").get(c.id,user.id); }).map(c => { const open = timestamp(c.open_at); if (c.user_id === user.id && (open === null || open > Date.now())) return {...c,body:'',sealed:true}; return c.user_id === user.id ? c : {...c,user_id:''}; }); }
export function projectHangout(hangout: any,user: any) { if (!hangout) return hangout; const owner = ownerRecord(hangout.user_id); const safe = {...hangout,demo:hangout.demo || owner?.is_demo ? 1 : 0}; if (!canChat(hangout,user)) { safe.venue=''; safe.instructions=''; } return safe; }
export function listHangouts(user: any) { return (db.prepare('SELECT h.*,u.name,u.avatar,(SELECT COUNT(*) FROM join_requests j WHERE j.hangout_id=h.id AND j.status=\'approved\') AS participants,COALESCE((SELECT status FROM join_requests j WHERE j.hangout_id=h.id AND j.user_id=?),\'\') AS request_status FROM hangouts h JOIN users u ON u.id=h.user_id ORDER BY h.date ASC').all(user?.id || '') as any[]).filter(h => { if (h.user_id === user?.id) return true; const owner = ownerRecord(h.user_id); if (owner?.role === 'suspended' || demoWorkspace(owner) || blocked(user?.id,h.user_id)) return false; return h.visibility === 'public' || (h.visibility === 'invited' && !!user && !!db.prepare("SELECT 1 FROM access_grants WHERE item_type='hangout' AND item_id=? AND user_id=?").get(h.id,user.id)); }).map(h => projectHangout(h,user)); }
export function projectPost(post: any,user: any) { if (!post) return post; const owner = ownerRecord(post.user_id); const value = {...post,demo:post.demo || owner?.is_demo ? 1 : 0}; if (value.anonymous && value.user_id !== user?.id) return {...value,name:'Anonymous storyteller',username:'anonymous',avatar:'',user_id:'',publication:'',collection_id:''}; if (value.collection_id && value.user_id !== user?.id) { const collection = db.prepare('SELECT * FROM collections WHERE id=?').get(value.collection_id); if (!collectionVisible(collection,user)) value.collection_id=''; } return value; }
export function projectComment(comment: any,post: any,user: any) { if (post?.anonymous && comment.user_id === post.user_id && user?.id !== post.user_id) return {...comment,name:'Anonymous storyteller',avatar:'',user_id:''}; return comment; }

export function resolveGrants(type: string,recipients: unknown,user: any) {
  if (recipients === undefined) return null;
  const people: string[] = [];
  const rawRecipients = String(recipients || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  for (const raw of rawRecipients) {
    const person = db.prepare('SELECT id FROM users WHERE lower(email)=? OR lower(username)=?').get(raw,raw) as any;
    if (!person) { if (type !== 'letter') throw new AppError('Use the email or username of a registered member.',400); continue; }
    if (person.id === user.id) continue;
    if (blocked(user.id,person.id)) throw new AppError('You cannot share with a blocked member.',403);
    people.push(person.id);
  }
  if (type === 'letter' && rawRecipients.length && !people.length) throw new AppError('Use the email or username of a registered member to share this letter.',400);
  return [...new Set(people)];
}
export function replaceGrants(type: string,key: string,recipients: unknown,user: any) {
  const people = resolveGrants(type,recipients,user); if (people === null) return;
  db.prepare('DELETE FROM access_grants WHERE item_type=? AND item_id=?').run(type,key);
  for (const personId of people) db.prepare('INSERT OR IGNORE INTO access_grants VALUES(?,?,?)').run(type,key,personId);
}

export function mediaLinks(mediaId: string): any[] {
  const url = `/api/media/${mediaId}`; const links: any[] = [];
  for (const p of db.prepare('SELECT * FROM posts WHERE image=? OR video=? OR audio=?').all(url,url,url) as any[]) links.push({type:'post',id:p.id,visibility:p.status === 'draft' ? 'private' : p.visibility,record:p});
  for (const l of db.prepare('SELECT * FROM letters WHERE image=?').all(url) as any[]) links.push({type:'letter',id:l.id,visibility:l.visibility,record:l});
  for (const c of db.prepare('SELECT * FROM collections WHERE cover=?').all(url) as any[]) links.push({type:'collection',id:c.id,visibility:c.visibility,record:c});
  for (const h of db.prepare('SELECT * FROM hangouts WHERE image=?').all(url) as any[]) links.push({type:'hangout',id:h.id,visibility:h.visibility,record:h});
  for (const p of db.prepare('SELECT * FROM publications WHERE cover=?').all(url) as any[]) links.push({type:'publication',id:p.id,visibility:'public',record:p});
  for (const u of db.prepare('SELECT * FROM users WHERE avatar=? OR cover=?').all(url,url) as any[]) links.push({type:'profile',id:u.id,visibility:profileVisibility(u),record:u});
  return links;
}
export function validateMedia(user: any,urls: unknown[],target: {type:string;id:string;visibility:string}) {
  for (const value of urls) {
    if (typeof value !== 'string' || !value.startsWith('/api/media/')) continue;
    const mediaId = value.split('/').pop()!; const media = db.prepare('SELECT * FROM media WHERE id=?').get(mediaId) as any;
    if (!media) throw new AppError('That upload is not available.',404);
    if (media.user_id !== user.id) throw new AppError('You can only attach your own uploads.',403);
    for (const link of mediaLinks(mediaId)) {
      if (link.type === target.type && link.id === target.id) continue;
      if (link.visibility !== target.visibility || (target.visibility === 'invited' && link.visibility === 'invited')) throw new AppError('This upload is already shared with a different audience. Upload a separate copy for this item.',409);
    }
  }
}
export function mediaVisible(media: any,user: any) {
  if (!media) return false;
  if (media.user_id === user?.id) return true;
  if (blocked(user?.id,media.user_id)) return false;
  for (const link of mediaLinks(media.id)) {
    if (link.type === 'post' && visiblePost(link.record,user)) return true;
    if (link.type === 'letter' && canReadLetter(link.record,user)) return true;
    if (link.type === 'collection' && collectionVisible(link.record,user)) return true;
    if (link.type === 'hangout') { const owner = ownerRecord(link.record.user_id); if (owner?.role !== 'suspended' && !demoWorkspace(owner) && (link.record.visibility === 'public' || canChat(link.record,user) || (link.record.visibility === 'invited' && user && db.prepare("SELECT 1 FROM access_grants WHERE item_type='hangout' AND item_id=? AND user_id=?").get(link.id,user.id)))) return true; }
    if (link.type === 'publication') { const owner = ownerRecord(link.record.user_id); if (owner?.role !== 'suspended' && !demoWorkspace(owner) && !blocked(user?.id,owner?.id)) return true; }
    if (link.type === 'profile' && profileVisible(link.record,user)) return true;
  }
  return false;
}

function seed(db: Database.Database) {
if (!db.prepare("SELECT id FROM users WHERE id='demo-ada'").get()) {
 const people = [
 ['demo-ada','Ada Okafor','ada.okafor','avatar1','Collecting little moments, big feelings, and stories that feel like home.','Port Harcourt'],
 ['demo-daniel','Daniel Eze','daniel.eze','avatar2','A camera, a notebook, and a little curiosity.','Port Harcourt'],
 ['demo-chioma','Chioma Nwosu','chioma.n','avatar3','Finding the extraordinary in ordinary days.','Lagos'],
 ['demo-tobi','Tobi Adebayo','tobi.a','avatar4','Good coffee. Better conversations.','Port Harcourt'],
 ['demo-amara','Amara James','amara.j','avatar5','Letters, light, and everything in between.','Abuja']
 ];
 for (const [uid,name,username,avatar,bio,area] of people) db.prepare('INSERT INTO users(id,email,username,name,bio,avatar,area,is_demo,opt_in,interests) VALUES(?,?,?,?,?,?,?,1,1,?)').run(uid,`${username}@example.invalid`,username,name,bio,`/images/${avatar}.jpg`,area,JSON.stringify(['Photography','Coffee','Friendship']));
 const posts = [
 ['story-1','demo-ada','The people who feel like home','Some people don’t need a lifetime to leave a mark. Sometimes, all it takes is a shared laugh, a late-night conversation, or someone who remembers how you take your coffee.\n\nI used to think home was a place. A familiar street, a room with my things, a door that always opened for me. But this year taught me something different. Home is a voice that says “you can tell me” and means it. It is a friend who shows up without being asked.\n\nTo the people who have made ordinary days feel a little less ordinary: thank you. You are my favourite kind of home.','Friendship','friends','story','2026-12-21 08:30:00'],
 ['story-2','demo-daniel','A summer we never wanted to end','We had no plans, very little money, and all the time in the world. Just a borrowed car, a playlist we knew by heart, and a road that seemed to go on forever.\n\nLooking back, it wasn’t the places we went that mattered. It was singing the wrong lyrics. Missing the turn. Stopping for roadside fruit and staying for an hour.\n\nSome memories don’t need a caption. They just need to be kept.','Memories','coast','story','2026-12-20 15:00:00'],
 ['story-3','demo-chioma','To the version of me that kept going','Dear me,\n\nI know you thought nobody noticed. The quiet courage it took to begin again. The mornings you showed up even when you weren’t sure you could.\n\nBut I noticed. And I am proud of you.\n\nHere is to everything we have learned, everything we have let go of, and everything that is still waiting for us.','Personal growth','flowers','letter','2026-12-19 10:00:00'],
 ['story-4','demo-tobi','Sunday mornings, our little tradition','The coffee is never quite right. The table is always too small. Someone is always running late.\n\nAnd I wouldn’t change a thing.\n\nHere’s to the traditions we make without meaning to, and to the people who make them worth keeping.','Family','coffee','story','2026-12-18 09:00:00'],
 ['story-5','demo-amara','Things I wish I had said sooner','Thank you for the small things. For checking in. For making space. For seeing me when I felt invisible.\n\nI don’t know if these words will ever find you. But writing them feels like letting a little light into a room I have kept closed for too long.','Letters never sent','books','letter','2026-12-17 14:00:00'],
 ['story-6','demo-ada','A little moment, a lasting memory','A quiet walk. The last light of the day. Sometimes the best stories are the ones we almost walk past.','Memories','beach','video','2026-12-16 18:00:00']
 ];
 for (const [pid,uid,title,body,category,image,format,date] of posts) db.prepare('INSERT INTO posts(id,user_id,title,body,category,image,video,format,created_at,demo,hashtags) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run(pid,uid,title,body,category,`/images/${image}.jpg`,format==='video'?'/videos/flowers.mp4':'',format,date,'#afterwords #memories');
 const outings = [
 ['hangout-1','demo-tobi','Coffee, conversations & new friends','A slow Saturday morning, a good cup of coffee, and a few new faces. Come as you are. We’ll meet at a public café in GRA.','Coffee & conversations','2026-12-27','10:00','GRA, Port Harcourt','Coffee House, GRA',8,'₦3,000 – ₦5,000','coffee'],
 ['hangout-2','demo-ada','A Christmas picnic by the water','Let’s make a little festive magic. Bring a snack, a blanket, and your favourite story. Families and friends welcome.','Christmas hangouts','2026-12-25','15:00','Port Harcourt','Public waterfront park',12,'₦2,000 – ₦4,000','beach'],
 ['hangout-3','demo-daniel','Golden hour photo walk','Explore the city through a different lens. All cameras welcome — even the one in your pocket.','Explore the city','2026-12-28','16:30','Old GRA, Port Harcourt','GRA public square',6,'Free','city']
 ];
 for (const [hid,uid,title,desc,cat,date,time,area,venue,cap,budget,image] of outings) db.prepare('INSERT INTO hangouts(id,user_id,title,description,category,date,time,area,venue,capacity,budget,image,demo) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1)').run(hid,uid,title,desc,cat,date,time,area,venue,cap,budget,`/images/${image}.jpg`);
 for (const [index,hid] of ['hangout-1','hangout-2','hangout-3'].entries()) db.prepare("INSERT INTO join_requests(id,hangout_id,user_id,status) VALUES(?,?,?,'approved')").run(`demo-join-${index}`,hid,['demo-chioma','demo-amara','demo-tobi'][index]);
}
}
export default db;
