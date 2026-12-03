// koubo new：建一条新片，并放进一份现在就能渲的骨架（自动取景、空位、混音标准都接好）。
// 骨架要读粗剪的产物（aroll.mp4 / voice.wav / media.json / captions.json）；还没粗剪就先告诉下一步跑什么。
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {die, KIT as ROUGH} from '../../rough-cut/src/lib.mjs';

export const newFilm = ({kit, project, slug, title, force, code = false, quiet = false, theme}) => {
  if (theme !== undefined && theme !== 'dark' && theme !== 'light') die('--theme 只能是 dark（暖黑舞台，默认）或 light（作者 VI 亮色：奶油舞台）');
  if (project !== 'portrait') die('第 0 期骨架只有竖版；横版先用工程里的 npm run film -- new 和剪辑表');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) die('slug 只用小写英文、数字和连字符');
  const cfgFile = [path.join(ROUGH, 'projects.json'), path.join(ROUGH, 'projects.example.json')].find((p) => fs.existsSync(p));
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))[project];
  const root = path.resolve(ROUGH, cfg.root);
  const film = path.join(root, cfg.films, slug);
  const pub = path.join(root, cfg.public, slug);
  const edit = path.join(root, cfg.projects, slug, 'edit');
  const app = path.resolve(film, '../../..');
  const rc = `node ${path.join(ROUGH, 'src/cli.mjs').replace(/\\/g, '/')}`;
  const at = `--project ${project} --slug ${slug}`;

  if (!fs.existsSync(film)) {
    const r = spawnSync(process.execPath, ['scripts/film.mjs', 'new', slug, title], {cwd: app, encoding: 'utf8'});
    if (r.status !== 0) die(`建片失败：${(r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | ')}`);
    console.log(`建好目录：${path.relative(root, film)}、projects/${slug}/、public/projects/${slug}/（FILMS.md 加了一行）`);
  }
  // 明暗主题（2026-11-23）：koubo start 建目录时片表还写不了（没字幕），先记在片子目录的 .koubo-theme，等字幕出来、答卡流程再调 new 时读回来
  const themeMark = path.join(film, '.koubo-theme');
  if (theme) fs.writeFileSync(themeMark, theme);
  else if (fs.existsSync(themeMark)) theme = fs.readFileSync(themeMark, 'utf8').trim();
  // captions 在片子目录建之前生成的话会落在 edit/，挪过来
  const capFilm = path.join(film, 'captions.json');
  const capEdit = path.join(edit, 'captions.json');
  if (!fs.existsSync(capFilm) && fs.existsSync(capEdit)) fs.copyFileSync(capEdit, capFilm);

  const need = [
    [path.join(pub, 'aroll.mp4'), `${rc} chunks <原片> ${at}  →  改 edit/rough-cut.json  →  ${rc} cut ${at}`],
    [path.join(pub, 'voice.wav'), `${rc} cut ${at}`],
    [path.join(pub, 'media.json'), `${rc} face ${at}`],
    [capFilm, `${rc} captions --draft ${at}  →  改字另存 source/字幕.srt  →  ${rc} captions ${at}`],
  ].filter(([f]) => !fs.existsSync(f));
  if (need.length) {
    if (quiet) return; // koubo start 只要目录，粗剪由答卡流程接着做
    console.log('还缺粗剪的产物，先做完再跑一次 koubo new：');
    for (const [f, how] of need) console.log(`  缺 ${path.relative(root, f)}\n     ${how}`);
    return;
  }
  const dst = path.join(film, 'Film.tsx');
  const cur = fs.existsSync(dst) ? fs.readFileSync(dst, 'utf8') : '';
  const untouched = !cur || /PortraitNewVideo|koubo new 生成的骨架|koubo new 生成：片表/.test(cur);
  if (!untouched && !force) die(`${path.relative(root, dst)} 已经有人写过了，不覆盖（确定要重来加 --force）`);
  // __KM__ = 本机的 koubo 命令（模板里不写死路径）
  const fill = (s) => s.replaceAll('__SLUG__', slug).replaceAll('__TITLE__', title).replaceAll('__KM__', km);
  const km = `node ${path.join(kit, 'koubo.mjs').replace(/\\/g, '/')}`;
  if (code) {
    for (const f of ['Film.tsx', 'beats.ts']) fs.writeFileSync(path.join(film, f), fill(fs.readFileSync(path.join(kit, 'templates', project, f), 'utf8')));
    console.log(`手写代码的骨架写好了：${path.relative(root, dst)}（现在就能渲：人物 + 字幕）`);
    console.log(`下一步：照文件头的三处改，然后\n  ${km} check ${at}`);
    return;
  }
  // 片表骨架：Film.tsx 只是把片表交给渲染器，以后只改 film.json
  fs.writeFileSync(dst, fill(fs.readFileSync(path.join(kit, 'templates', project, 'SheetFilm.tsx'), 'utf8')));
  // 片子目录是手动建的（没走 film.mjs new）时没有 entry.tsx，渲不了：补一个只登记 Film 的
  const entry = path.join(film, 'entry.tsx');
  if (!fs.existsSync(entry))
    fs.writeFileSync(
      entry,
      [
        "import React from 'react';",
        "import {Composition, registerRoot} from 'remotion';",
        "import {Film, FILM_FRAMES, FILM_SIZE} from './Film';",
        '',
        'const Root: React.FC = () => <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={FILM_SIZE.w} height={FILM_SIZE.h} />;',
        'registerRoot(Root);',
        '',
      ].join('\n'),
    );
  const sheetFile = path.join(film, 'film.json');
  if (!fs.existsSync(sheetFile) || force) {
    const caps = JSON.parse(fs.readFileSync(capFilm, 'utf8'));
    const starter = {
      ...(theme === 'light' ? {theme: 'light'} : {}),
      schema: 'koubo.sheet/1',
      title,
      music: {bpm: 104},
      captions: {keep: [], marks: []},
      blocks: [{type: 'talk', shape: 'card'}, ...(caps.length >= 4 ? [{type: 'talk', shape: 'full', from: String(Math.min(caps.length, 3))}] : [])],
      fx: [],
    };
    fs.writeFileSync(sheetFile, JSON.stringify(starter, null, 1));
  }
  console.log(`片表写好了：${path.relative(root, sheetFile)}（现在就能渲：人物 + 字幕）`);
  console.log(`以后只改这张片表，不写代码。能填什么：\n  ${km} types --project ${project}`);
  console.log(`改完先校验（几秒）：\n  ${km} sheet ${at}\n渲染前体检：\n  ${km} check ${at}`);
};
