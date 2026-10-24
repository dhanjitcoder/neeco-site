import json, urllib.request, sys
sys.path.insert(0, 'scripts'); from content import *
def q(sql):
    r=urllib.request.Request('https://api.supabase.com/v1/projects/ufucsnoxlkyojmtpcadg/database/query',data=json.dumps({'query':sql}).encode(),headers={'Content-Type':'application/json'},method='POST')
    try: return json.loads(urllib.request.urlopen(r).read())
    except urllib.error.HTTPError as e: print(e.code,e.read()[:800]); raise
L=lambda s: "'"+s.replace("'","''")+"'" if s is not None else 'null'
J=lambda o: L(json.dumps(o, ensure_ascii=False))+'::jsonb'
sql=["begin;","delete from sections; delete from pages; delete from posts;",
 f"insert into site_settings(id,data) values (1,{J(SETTINGS)}) on conflict (id) do update set data=excluded.data, updated_at=now();"]
for i,p in enumerate(PAGES):
    sql.append(f"with p as (insert into pages(slug,title,nav_label,show_in_nav,position,seo_description) values ({L(p['slug'])},{L(p['title'])},{L(p['nav_label'])},{str(p['show_in_nav']).lower()},{i},{L(p.get('seo_description'))}) returning id) insert into sections(page_id,type,position,visible,data) select p.id, v.type, v.pos, v.vis, v.data from p, (values " +
      ",".join(f"({L(s['type'])},{j},{str(s['visible']).lower()},{J(s['data'])})" for j,s in enumerate(p['sections'])) + ") as v(type,pos,vis,data);")
for p in POSTS:
    sql.append(f"insert into posts(slug,title,excerpt,content,author,tags,published,published_at) values ({L(p['slug'])},{L(p['title'])},{L(p['excerpt'])},{L(p['content'])},{L(p['author'])},array[{','.join(L(t) for t in p['tags'])}]::text[],true,now());")
sql.append("commit;")
print(q("\n".join(sql)))
print(q("select slug,(select count(*) from sections s where s.page_id=pages.id) from pages order by position"))
