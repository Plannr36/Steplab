import sneakersImg from './images/steplab_sneakers_hero_1796632427101.jpg';
import runningImg from './images/steplab_running_mesh_1796632428080.jpg';
import courtImg from './images/steplab_court_suede_1796632427287.jpg';
import oxfordImg from './images/steplab_formal_oxford_1796632427457.jpg';
import sandalsImg from './images/steplab_slides_sandals_1796632427884.jpg';
import careImg from './images/steplab_care_workshop_1796632428452.jpg';

export type CatalogImageKey = 'sneakers' | 'running' | 'court' | 'oxford' | 'sandals' | 'care';

export const catalogImages: Record<CatalogImageKey, string> = {
  sneakers: sneakersImg,
  running: runningImg,
  court: courtImg,
  oxford: oxfordImg,
  sandals: sandalsImg,
  care: careImg,
};

export function getProductImage(imageKey?: CatalogImageKey): string {
  return catalogImages[imageKey || 'sneakers'];
}
