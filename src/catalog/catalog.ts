import {
  PropertyColor,
  PropertyEnum,
  PropertyString,
  PropertyNumber,
  PropertyLengthMeasure,
  PropertyToggle,
  PropertyCheckbox,
  PropertyHidden,
  PropertyReadOnly
} from './properties/export';

import { UNIT_CENTIMETER } from '../constants';

interface Category {
  name: string;
  label: string;
  elements: any[];
  categories: any[];
}

interface PropertyTypeEntry {
  type: string;
  Viewer: any;
  Editor: any;
}

interface ElementJson {
  name: string;
  prototype?: any;
  info?: {
    tag?: string;
    description?: string;
    image?: string;
    [key: string]: any;
  };
  render2D?: any;
  render3D?: any;
  properties?: {
    [key: string]: {
      type?: string;
      defaultValue?: any;
      [key: string]: any;
    };
  };
  [key: string]: any;
}

export default class Catalog {

  elements: { [key: string]: ElementJson };
  categories: { [key: string]: Category };
  propertyTypes: { [key: string]: PropertyTypeEntry };
  unit: string;

  constructor(unit: string = UNIT_CENTIMETER) {
    this.elements = {};
    this.categories = { root: { name: 'root', label: '/', elements: [], categories: [] } };
    this.propertyTypes = {};
    this.unit = unit;

    this.registerMultiplePropertyType([
      ['color', PropertyColor, PropertyColor],
      ['enum', PropertyEnum, PropertyEnum],
      ['string', PropertyString, PropertyString],
      ['number', PropertyNumber, PropertyNumber],
      ['length-measure', PropertyLengthMeasure, PropertyLengthMeasure],
      ['toggle', PropertyToggle, PropertyToggle],
      ['checkbox', PropertyCheckbox, PropertyCheckbox],
      ['hidden', PropertyHidden, PropertyHidden],
      ['read-only', PropertyReadOnly, PropertyReadOnly]
    ]);
  }

  /** @description Get catalog's element */
  getElement(type: string): ElementJson {
    if (this.hasElement(type)) {
      return this.elements[type];
    }
    throw new Error(`Element ${type} does not exist in catalog`);
  }

  /** @description Get catalog category */
  getCategory(categoryName: string): Category {
    if (this.hasCategory(categoryName)) {
      return this.categories[categoryName];
    }
    throw new Error(`Category ${categoryName} does not exist in catalog`);
  }

  /** @description Return type of a specfied property */
  getPropertyType(type: string): PropertyTypeEntry {
    if (this.propertyTypes.hasOwnProperty(type)) {
      return this.propertyTypes[type];
    }
    throw new Error(`Element ${type} does not exist in catalog`);
  }

  /** @description Register a new element */
  registerElement(json: ElementJson): void {
    json.properties = json.properties || {};
    if (this.validateElement(json)) {
      this.elements[json.name] = json;
      this.categories.root.elements.push(this.elements[json.name]);
    }
  }

  /** @description Register multiple elements */
  registerMultipleElements(elementArray: ElementJson[]): void {
    elementArray.forEach(el => this.registerElement(el));
  }

  /** @description Register a new property */
  registerPropertyType(type: string, Viewer: any, Editor: any): void {
    this.propertyTypes[type] = { type, Viewer, Editor };
  }

  /** @description Register multiple property */
  registerMultiplePropertyType(propertyTypeArray: [string, any, any][]): void {
    propertyTypeArray.forEach(el => this.registerPropertyType(...el));
  }

  /** @description Validate an element */
  validateElement(json: ElementJson): boolean {
    if (!json.hasOwnProperty('name')) throw new Error('Element not valid');

    let name = json.name;
    if (!json.hasOwnProperty('prototype')) throw new Error(`Element ${name} doesn't have prototype`);

    if (!json.hasOwnProperty('info')) throw new Error(`Element ${name} doesn't have info`);
    if (!json.info!.hasOwnProperty('tag')) throw new Error(`Element ${name} doesn't have tag`);
    if (!json.info!.hasOwnProperty('description')) throw new Error(`Element ${name} doesn't have description`);
    if (!json.info!.hasOwnProperty('image')) throw new Error(`Element ${name} doesn't have image`);

    if (!json.hasOwnProperty('render2D')) throw new Error(`Element ${name} doesn't have render2D handler`);
    if (!json.hasOwnProperty('render3D')) throw new Error(`Element ${name} doesn't have render3D handler`);
    if (!json.hasOwnProperty('properties')) throw new Error(`Element ${name} doesn't have properties`);

    for (let propertyName in json.properties) {
      let propertyConfigs = json.properties[propertyName];
      if (!propertyConfigs.hasOwnProperty('type')) throw new Error(`Element ${name}, Property ${propertyName} doesn't have type`);
      if (!propertyConfigs.hasOwnProperty('defaultValue')) throw new Error(`Element ${name}, Property ${propertyName} doesn't have defaultValue`);
    }

    return true;
  }

  /** @description Check if catalog has element */
  hasElement(type: string): boolean {
    return this.elements.hasOwnProperty(type);
  }

  /** @description Register a new category */
  registerCategory(name: string, label: string, childs?: any[]): Category | null {
    if (this.validateCategory(name, label)) {
      this.categories[name] = { name, label, categories: [], elements: [] };
      this.categories.root.categories.push(this.categories[name]);

      if (childs && childs.length) {
        childs.forEach(el => this.addToCategory(name, el));
      }

      return this.categories[name];
    }
    return null;
  }

  /** @description Add an element to the specified category */
  addToCategory(name: string, child: any): void {
    if (this.hasElement(child.name)) {
      this.categories[name].elements.push(child);
      this.categories.root.elements.splice(this.categories.root.elements.indexOf(child), 1);
    } else if (this.hasCategory(child.name)) {
      this.categories[name].categories.push(child);
      this.categories.root.categories.splice(this.categories.root.categories.indexOf(child), 1);
    } else {
      throw new Error(`child ${child} is either category nor element`);
    }
  }

  /** @description Check if category contain element */
  categoryHasElement(categoryName: string, elementName: string): boolean {
    return this.hasCategory(categoryName) && this.categories[categoryName].elements.some(el => el.name === elementName);
  }

  /** @description Validate a category */
  validateCategory(name: string, label: string): boolean {
    if (!name) {
      throw new Error('Category has undefined name');
    }
    if (name === '') {
      throw new Error('Category has empty name');
    }
    if (this.hasCategory(name)) {
      throw new Error('Category has already been registered');
    }

    return true;
  }

  /** @description Verify if catalog already contain a category with specified name */
  hasCategory(categoryName: string): boolean {
    return this.categories.hasOwnProperty(categoryName);
  }

}