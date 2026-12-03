// 《45岁以上高管出来动不动就摆架子》竖版。koubo new 生成：片表出片——画面全部来自同目录的 film.json，这个文件不用改。
// 改片子 = 改 film.json。能填什么：node koubo/koubo.mjs types --project portrait
// 改完校验：node koubo/koubo.mjs sheet --project portrait --slug demo
import React from 'react';
import {SheetFilm, SheetMedia, sheetFrames} from '../../claude-kit/sheet/SheetFilm';
import type {Sheet} from '../../claude-kit/sheet/core';
import sheet from './film.json';
import caps from './captions.json';
import media from '../../../public/projects/demo/media.json';

const MEDIA = media as unknown as SheetMedia;
export const Film: React.FC = () => <SheetFilm sheet={sheet as unknown as Sheet} caps={caps} media={MEDIA} slug="demo" />;
export const FILM_FRAMES = sheetFrames(MEDIA);
export const FILM_SIZE = {w: 1080, h: 1920};
