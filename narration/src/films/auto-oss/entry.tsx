import {registerRoot} from 'remotion';
import {makeRoot} from '../../engine/root';
import {LINES, SHEET} from './sheet.generated';

registerRoot(makeRoot(SHEET, LINES));
