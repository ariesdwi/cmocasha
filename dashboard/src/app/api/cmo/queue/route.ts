import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(process.cwd(), '..');

function getJsonFiles(dir: string, items: any[], status: string) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getJsonFiles(fullPath, items, status);
    } else if (file.endsWith('.json')) {
      try {
        const content = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        content.status = status;
        content._filename = file;
        content._filepath = fullPath;
        items.push(content);
      } catch (e) {
        console.error('Error parsing', fullPath, e);
      }
    }
  }
}

export async function GET() {
  const rootDir = path.join(ROOT, 'data');
  const items: any[] = [];

  getJsonFiles(path.join(rootDir, 'queue'),  items, 'pending');
  getJsonFiles(path.join(rootDir, 'posted'), items, 'posted');
  getJsonFiles(path.join(rootDir, 'failed'), items, 'failed');

  return NextResponse.json(items);
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { filepath, caption, format, hook, niche, cta, posting_time, hashtags, slides } = body;
    if (!filepath) {
      return NextResponse.json({ error: 'filepath is required' }, { status: 400 });
    }
    // Safety: only allow writes inside the project data/ directory
    const resolved = path.resolve(filepath);
    const dataDir  = path.resolve(path.join(ROOT, 'data'));
    if (!resolved.startsWith(dataDir)) {
      return NextResponse.json({ error: 'Invalid filepath' }, { status: 403 });
    }
    if (!fs.existsSync(resolved)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
    const data = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    // Caption
    if (typeof caption === 'string') {
      data.caption = caption;
      if (data.content?.caption_reels !== undefined) data.content.caption_reels = caption;
      if (data.caption_reels !== undefined) data.caption_reels = caption;
    }
    // Other editable fields
    if (typeof format === 'string' && format.trim()) data.format = format.trim();
    if (typeof hook   === 'string' && hook.trim())   { data.hook = hook.trim(); if (data.content) data.content.hook = hook.trim(); }
    if (typeof niche  === 'string' && niche.trim())  data.niche = niche.trim();
    if (typeof cta    === 'string' && cta.trim())    { data.cta = cta.trim(); if (data.content) data.content.cta_primary = cta.trim(); }
    if (typeof posting_time === 'string' && posting_time.trim()) data.posting_time = posting_time.trim();
    if (typeof hashtags === 'string' && hashtags.trim()) {
      const tags = hashtags.split(/[\n,\s]+/).map((t: string) => t.trim()).filter((t: string) => t.startsWith('#') ? t : '#' + t).map((t: string) => t.startsWith('#') ? t : '#' + t);
      data.hashtags = tags;
      if (data.content) data.content.hashtags = tags;
    }
    if (typeof slides === 'string' && slides.trim()) {
      const slideArr = slides.split('\n').map((s: string) => s.trim()).filter(Boolean);
      data.slides = slideArr;
      data.carousel_slides = slideArr;
    }
    fs.writeFileSync(resolved, JSON.stringify(data, null, 2), 'utf8');
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
