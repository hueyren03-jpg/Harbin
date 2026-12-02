import type { Camera } from '../timeline';
import type { Project,Size } from './projection';
export type MapTheme='light'|'dark'|'satellite'|'offline';
export type OnlineTheme=Exclude<MapTheme,'offline'>;
export interface MapAdapter {
  setCamera(camera:Camera,size:Size):void;
  project:Project;
  destroy():void;
}
