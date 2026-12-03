import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Film, FILM_FRAMES, FILM_SIZE} from './Film';

const Root: React.FC = () => <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={FILM_SIZE.w} height={FILM_SIZE.h} />;
registerRoot(Root);
