import WallFactory from './factories/wall-factory';
import AreaFactory from './factories/area-factory';
import Translator from '../translator/translator';

const translator = new Translator();

/**
 * Register all default catalog elements
 * @param {object} catalog - Catalog instance
 * @param {object} textures - Available textures
 */
export default function registerElements(catalog, textures = {}) {
  // Register Wall element
  const wallElement = WallFactory('wall', {
    title: 'Стена',
    tag: 'wall',
    description: 'Стена здания',
    image: ''
  }, textures);

  catalog.registerElement(wallElement);

  // Register Area element
  const areaElement = AreaFactory({
    name: 'area',
    info: {
      title: 'Область',
      tag: 'area',
      description: 'Область/помещение',
      image: ''
    }
  });

  catalog.registerElement(areaElement);
}