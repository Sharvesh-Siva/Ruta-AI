import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

describe('Firestore Security Rules & Blueprint Invariants', () => {
  const rulesText = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  it('includes global default-deny catch-all rule', () => {
    expect(rulesText).toContain('match /{document=**}');
    expect(rulesText).toContain('allow read, write: if false;');
  });

  it('enforces verified email ownership on user root and subcollections', () => {
    expect(rulesText).toContain('request.auth.token.email_verified == true');
    expect(rulesText).toContain('request.auth.uid == uid');
  });

  it('enforces ID poisoning protection on single-document operations', () => {
    expect(rulesText).toContain("id.matches('^[a-zA-Z0-9_\\\\-]+$')");
    expect(rulesText).toContain('isValidId(uid)');
    expect(rulesText).toContain('isValidId(trialId)');
    expect(rulesText).toContain('isValidId(assessmentId)');
    expect(rulesText).toContain('isValidId(evidenceId)');
  });

  it('forbids client-side fabrication of verified evidence and preserves ledger immutability', () => {
    expect(rulesText).toContain("data.sourceType in ['self-reported', 'assessed', 'applied']");
    expect(rulesText).toMatch(/match \/evidence\/\{evidenceId\}[\s\S]*?allow update: if false;/);
    expect(rulesText).toMatch(/match \/roadmapVersions\/\{versionId\}[\s\S]*?allow update: if false;/);
  });

  it('covers every collection defined in firebase-blueprint.json', () => {
    const paths = Object.keys(blueprint.firestore);
    for (const colPath of paths) {
      const segments = colPath.split('/').filter(Boolean);
      const collectionName = segments.length === 2 ? '/users/{uid}' : `/${segments[2]}/{${segments[3].slice(1, -1)}}`;
      expect(rulesText).toContain(collectionName);
    }
  });
});
