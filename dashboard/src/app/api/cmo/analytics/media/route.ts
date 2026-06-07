import { NextResponse } from 'next/server';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(process.cwd(), '..');
const VENV_PYTHON = path.join(ROOT, 'venv', 'bin', 'python');
const PYTHON = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : 'python3';

export async function GET(req: Request) {
  const token = process.env.META_ACCESS_TOKEN;
  const igId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;

  if (!token || !igId) {
    return NextResponse.json(
      { error: 'META_ACCESS_TOKEN atau INSTAGRAM_BUSINESS_ACCOUNT_ID belum diisi di .env' },
      { status: 400 }
    );
  }

  const { searchParams } = new URL(req.url);
  const limit = searchParams.get('limit') || '100';

  const py = `
import os, json, requests, time, warnings
from concurrent.futures import ThreadPoolExecutor, as_completed

warnings.filterwarnings('ignore', message='.*LibreSSL.*')
warnings.filterwarnings('ignore', message='.*NotOpenSSLWarning.*')

token = os.getenv('META_ACCESS_TOKEN', '')
ig_id = os.getenv('INSTAGRAM_BUSINESS_ACCOUNT_ID', '')
limit = int(os.getenv('MEDIA_LIMIT', '100'))
base = 'https://graph.facebook.com/v19.0'

session = requests.Session()

def gget(url, params):
  for _ in range(2):
    try:
      r = session.get(url, params=params, timeout=12)
      r.raise_for_status()
      return r.json()
    except Exception:
      time.sleep(0.2)
  return {}

def fetch_insights(m):
    mid = m.get('id')
    mtype = m.get('media_type', '')
    is_collab = m.get('_collab', False)
    item = {
        'id': mid,
        'caption': (m.get('caption') or '')[:120],
        'media_type': mtype,
        'media_product_type': m.get('media_product_type'),
        'media_url': m.get('media_url') or m.get('thumbnail_url', ''),
        'thumbnail_url': m.get('thumbnail_url', ''),
        'permalink': m.get('permalink', ''),
        'timestamp': m.get('timestamp', ''),
        'likes': m.get('like_count', 0),
        'comments': m.get('comments_count', 0),
        'saves': 0, 'shares': 0, 'reach': 0,
        'impressions': 0, 'views': 0, 'plays': 0,
        'is_collab': is_collab,
    }
    if not is_collab:
        try:
            metrics = 'views,reach,saved,shares,total_interactions'
            if mtype == 'VIDEO':
                metrics += ',ig_reels_avg_watch_time'
            mi = gget(f'{base}/{mid}/insights', {'metric': metrics, 'access_token': token})
            for entry in mi.get('data', []):
                vals = entry.get('values', [])
                val = vals[0].get('value', 0) if vals else 0
                if not isinstance(val, (int, float)):
                    val = 0
                name = entry.get('name', '')
                if name == 'views': item['views'] = val; item['impressions'] = val
                elif name == 'reach': item['reach'] = val
                elif name == 'saved': item['saves'] = val
                elif name == 'shares': item['shares'] = val
                elif name == 'ig_reels_avg_watch_time': item['plays'] = item['views']
        except Exception:
            pass
    item['engagement'] = item['likes'] + item['comments'] + item['saves'] + item['shares']
    item['engagement_rate'] = round((item['engagement'] / max(item['reach'], 1)) * 100, 2) if item['reach'] else 0
    return item

try:
    media_resp = gget(f'{base}/{ig_id}/media', {
      'fields': 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count',
      'limit': str(limit),
      'access_token': token,
    })
    media_items = media_resp.get('data', [])
    owned_ids = {m['id'] for m in media_items}

    # Also fetch collab/tagged posts
    collab_ids = set()
    try:
        tags_resp = gget(f'{base}/{ig_id}/tags', {
          'fields': 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count',
          'limit': '50',
          'access_token': token,
        })
        for t in tags_resp.get('data', []):
            if t['id'] not in owned_ids:
                t['_collab'] = True
                media_items.append(t)
                collab_ids.add(t['id'])
    except Exception:
        pass

    results = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        futures = {executor.submit(fetch_insights, m): i for i, m in enumerate(media_items)}
        result_map = {}
        for future in as_completed(futures):
            idx = futures[future]
            result_map[idx] = future.result()
        results = [result_map[i] for i in range(len(media_items))]

    print(json.dumps({'ok': True, 'media': results, 'count': len(results)}))
except Exception as e:
    print(json.dumps({'ok': False, 'error': str(e)}))
`;

  const r = spawnSync(PYTHON, ['-c', py], {
    cwd: ROOT,
    env: { ...process.env, MEDIA_LIMIT: limit },
    encoding: 'utf8',
    timeout: 120000,
  });

  const stdout = (r.stdout || '').trim();
  const stderr = (r.stderr || '').trim();

  if (!stdout) {
    return NextResponse.json(
      { error: `Python returned no output. Exit code: ${r.status}. Stderr: ${stderr.slice(0, 500)}` },
      { status: 500 }
    );
  }

  try {
    const data = JSON.parse(stdout);
    if (data?.ok === false) {
      return NextResponse.json({ error: data.error }, { status: 500 });
    }
    if (data?.ok === true) {
      delete data.ok;
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: `Invalid JSON from Python. Output: ${stdout.slice(0, 300)}. Stderr: ${stderr.slice(0, 300)}` },
      { status: 500 }
    );
  }
}
