/**
 * Woobi - 3D Studio Features
 * virtual-try-on/index.js - Public Module Interface & Factory
 */

import {
  GARMENT_CATEGORIES,
  GARMENT_CATALOG,
  DEFAULT_OUTFIT,
  getGarmentRecord,
  DYNAMIC_GARMENT_REGISTRY,
  registerDynamicGarment
} from './GarmentCatalog.js';
import { TryOnContract, TRY_ON_EVENTS } from './TryOnContract.js';
import { VirtualTryOn, createVirtualTryOn } from './VirtualTryOn.js';
import { GarmentTextureSynthesizer } from './GarmentTextureSynthesizer.js';
import { GarmentReconstructor3D } from './GarmentReconstructor3D.js';
import { FashnVtonClient, createFashnVtonClient } from './FashnVtonClient.js';
import { Hunyuan3DClient, createHunyuan3DClient } from './Hunyuan3DClient.js';
import { OpenTryOnClient, createOpenTryOnClient } from './OpenTryOnClient.js';

export {
  GARMENT_CATEGORIES,
  GARMENT_CATALOG,
  DEFAULT_OUTFIT,
  getGarmentRecord,
  DYNAMIC_GARMENT_REGISTRY,
  registerDynamicGarment,
  TryOnContract,
  TRY_ON_EVENTS,
  VirtualTryOn,
  createVirtualTryOn,
  GarmentTextureSynthesizer,
  GarmentReconstructor3D,
  FashnVtonClient,
  createFashnVtonClient,
  Hunyuan3DClient,
  createHunyuan3DClient,
  OpenTryOnClient,
  createOpenTryOnClient
};

if (typeof window !== 'undefined') {
  window.WoobiTryOn = {
    GARMENT_CATEGORIES,
    GARMENT_CATALOG,
    DEFAULT_OUTFIT,
    getGarmentRecord,
    DYNAMIC_GARMENT_REGISTRY,
    registerDynamicGarment,
    TryOnContract,
    TRY_ON_EVENTS,
    VirtualTryOn,
    createVirtualTryOn,
    GarmentTextureSynthesizer,
    GarmentReconstructor3D,
    FashnVtonClient,
    createFashnVtonClient,
    Hunyuan3DClient,
    createHunyuan3DClient,
    OpenTryOnClient,
    createOpenTryOnClient
  };
}
