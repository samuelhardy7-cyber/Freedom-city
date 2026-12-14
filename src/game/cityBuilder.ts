import * as THREE from 'three';
import { buildExteriorEntranceDoor, type ExteriorDoorRig } from './interiorBuilder';
import type { CityTextures } from './textures';
import {
  getAllWaterSurfaceCutouts,
  getCitySurfaceCutouts,
  RAIL_LINES,
  ROAD_TUNNELS,
  subtractRectsFromRect,
  type Rect2D,
} from './transitNetwork';
import type { BuildingSpec, CityLayout, HouseSpec, ParkedVehicleSpec, TrafficSignSpec } from './types';
import { getSingleBridgeHeight, OCEAN_SEABED_Y, WATER_SURFACE_Y } from './worldData';
import { computeAirportAircraftStands } from './airportAircraftLayout';
import { createAircraftAssetLibrary } from './aircraftMesh';
import {
  CENDEKIA_ZOO_CONNECTOR,
  GOLDEN_ZOO_JUNCTION_PIER,
  NEW_CIVIC_MILITARY_ISLAND,
} from './islandExpansion';

export interface BuiltCity {
  group: THREE.Group;
  skyDome: THREE.Mesh;
  animatedWaterMeshes: THREE.Mesh[];
  bayWater: THREE.Mesh;
  skyUniforms: {
    topColor: { value: THREE.Color };
    horizonColor: { value: THREE.Color };
    sunColor: { value: THREE.Color };
    sunDir: { value: THREE.Vector3 };
  };
  lampBulbMat: THREE.MeshStandardMaterial;
  windowGlowMat: THREE.MeshStandardMaterial;
  buildingWindowMats: THREE.MeshStandardMaterial[];
  roadMat: THREE.MeshStandardMaterial;
  exteriorDoors: Map<string, ExteriorDoorRig>;
  updateEnvironment: (elapsedTime: number, playerX?: number, playerZ?: number) => void;
  dispose: () => void;
}

export function buildCityScene(
  layout: CityLayout,
  textures: CityTextures,
  enableShadows: boolean,
): BuiltCity {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];
  const animatedWaterMeshes: THREE.Mesh[] = [];
  const buildingWindowMats: THREE.MeshStandardMaterial[] = [];
  const landmarkSpinners: Array<{
    obj: THREE.Object3D;
    speed: number;
    bobBaseY?: number;
    bobAmp?: number;
  }> = [];
  const underwaterFishSchools: Array<{
    pivot: THREE.Group;
    speed: number;
    phase: number;
    fishFins: THREE.Mesh[];
  }> = [];
  const underwaterMantas: Array<{
    group: THREE.Group;
    centerX: number;
    centerZ: number;
    radiusX: number;
    radiusZ: number;
    baseY: number;
    speed: number;
    phase: number;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
  }> = [];
  const underwaterKelp: Array<{ mesh: THREE.Mesh; phase: number; speed: number }> = [];
  const underwaterBubbles: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };

  // 1. Sky Dome (horizon-matched gradient shader updated by TimeOfDay, follows player)
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x4c8fd6) },
    horizonColor: { value: new THREE.Color(0xd7e9f6) },
    sunColor: { value: new THREE.Color(0xfff5db) },
    sunDir: { value: new THREE.Vector3(0.52, 0.72, 0.42).normalize() },
  };
  const skyGeo = trackGeo(new THREE.SphereGeometry(1650, 28, 18));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunColor;
        uniform vec3 sunDir;
        void main() {
          vec3 dir = normalize(vWorldPos - cameraPosition);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(h, 0.56));
          float sunDot = max(dot(dir, sunDir), 0.0);
          col = mix(col, sunColor, pow(sunDot, 22.0) * 0.72);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Global Ocean Surface (subdivided + shader waves + scrolling bump/currents), Deep Seabed, Island Land Bases
  const bayShaderUniforms = {
    uTime: { value: 0 },
  };
  const bayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b4f71,
      roughness: 0.11,
      metalness: 0.28,
      bumpMap: enableShadows ? textures.waterBumpMap : null,
      bumpScale: 0.24,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const waterCutoutChecks = getAllWaterSurfaceCutouts(layout.cities)
    .map(
      (r) =>
        `if (vWaterWorldPos.x >= ${r.minX.toFixed(1)} && vWaterWorldPos.x <= ${r.maxX.toFixed(1)} && vWaterWorldPos.z >= ${r.minZ.toFixed(1)} && vWaterWorldPos.z <= ${r.maxZ.toFixed(1)}) discard;`,
    )
    .join('\n         ');

  bayMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = bayShaderUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         varying vec3 vWaterWorldPos;
         varying float vWaterCrest;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 waterWp = modelMatrix * vec4(transformed, 1.0);
         float w1 = sin(waterWp.x * 0.085 + uTime * 1.45) * 0.085;
         float w2 = cos(waterWp.z * 0.11 - uTime * 1.25) * 0.07;
         float w3 = sin((waterWp.x * 0.17 + waterWp.z * 0.13) + uTime * 2.15) * 0.042;
         float waveH = w1 + w2 + w3;
         transformed.z += waveH;
         vWaterWorldPos = waterWp.xyz;
         vWaterCrest = waveH;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         varying vec3 vWaterWorldPos;
         varying float vWaterCrest;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         ${waterCutoutChecks}
         float inEastChannel = step(93.0, vWaterWorldPos.x) * step(vWaterWorldPos.x, 236.0) * step(-115.0, vWaterWorldPos.z) * step(vWaterWorldPos.z, 115.0);
         float inNSStrait = step(-115.0, vWaterWorldPos.x) * step(vWaterWorldPos.x, 115.0) * (step(-220.0, vWaterWorldPos.z) * step(vWaterWorldPos.z, -93.0) + step(93.0, vWaterWorldPos.z) * step(vWaterWorldPos.z, 220.0));
         float flowA = sin(vWaterWorldPos.x * 0.34 - uTime * (1.55 + inNSStrait * 0.95) + sin(vWaterWorldPos.z * 0.22 + uTime * 1.1) * 1.35);
         float flowB = sin(vWaterWorldPos.z * 0.42 - uTime * (1.85 + inEastChannel * 1.05) + cos(vWaterWorldPos.x * 0.27 - uTime * 0.9) * 1.2);
         float ripple = clamp((flowA + flowB) * 0.25 + 0.5, 0.0, 1.0);
         float crestFactor = smoothstep(0.02, 0.15, vWaterCrest);
         vec3 deepTint = vec3(0.005, 0.065, 0.155);
         vec3 crestTint = vec3(0.018, 0.19, 0.29);
         vec3 foamTint = vec3(0.55, 0.82, 0.92);
         vec3 waterBase = mix(deepTint, crestTint, ripple * 0.52 + crestFactor * 0.48);
         float sparkle = pow(max(0.0, flowA * flowB), 3.0) * 0.34 + crestFactor * 0.16;
         diffuseColor.rgb = mix(waterBase, foamTint, clamp(sparkle, 0.0, 0.42));`,
      );
  };
  const waterSegs = enableShadows ? 64 : 24;
  const bayWater = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2600, 2600, waterSegs, waterSegs)),
    bayMat,
  );
  bayWater.rotation.x = -Math.PI / 2;
  bayWater.position.set(0, WATER_SURFACE_Y, 0);
  bayWater.receiveShadow = enableShadows;
  group.add(bayWater);

  // Flowing Directional Strait & Channel Current Ribbons + Coastal Breaking Surf Waves
  const channelFoamTex = trackTex(textures.waterFoamMap.clone());
  channelFoamTex.repeat.set(1.6, 5.5);
  channelFoamTex.needsUpdate = true;
  const channelCurrentMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: channelFoamTex,
      color: 0xdff7ff,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
    }),
  );

  // East Harbor Channel (flowing under Grand Harbor Bridge past Lighthouse & Beach)
  for (const cx of [124, 152, 182, 210]) {
    const ribbon = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18, 220, 1, 1)), channelCurrentMat);
    ribbon.rotation.x = -Math.PI / 2;
    ribbon.position.set(cx, WATER_SURFACE_Y + 0.06, 0);
    group.add(ribbon);
  }
  // North Skyway Strait & South Sunset Strait (east-west flowing channels under bridges)
  for (const sz of [-182, -152, -122, 122, 152, 182]) {
    const ribbon = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 210, 1, 1)), channelCurrentMat);
    ribbon.rotation.x = -Math.PI / 2;
    ribbon.rotation.z = Math.PI * 0.5;
    ribbon.position.set(0, WATER_SURFACE_Y + 0.06, sz);
    group.add(ribbon);
  }

  // Coastal Surf Wave Foam Bands washing gently onto sandy beaches
  const shoreFoamTex = trackTex(textures.waterFoamMap.clone());
  shoreFoamTex.repeat.set(1.0, 5.0);
  shoreFoamTex.needsUpdate = true;
  const shoreWaveBands: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseX: number;
    phase: number;
    dir: number;
  }> = [];
  const shoreDefs: Array<[number, number, number, number, number]> = [
    [108.5, 50.75, 86, 0.0, 1],
    [112.2, 50.75, 84, Math.PI * 0.85, 1],
    [225.2, 12.0, 110, 1.3, -1],
  ];
  for (const [bx, bz, len, phase, dir] of shoreDefs) {
    const smat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shoreFoamTex,
        color: 0xeafaff,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: true,
      }),
    );
    const smesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2, len, 1, 1)), smat);
    smesh.rotation.x = -Math.PI / 2;
    smesh.position.set(bx, WATER_SURFACE_Y + 0.085, bz);
    group.add(smesh);
    shoreWaveBands.push({ mesh: smesh, mat: smat, baseX: bx, phase, dir });
  }

  // Sandy Deep Ocean Floor (y = OCEAN_SEABED_Y = -13.5)
  const seabedSandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb9a882, roughness: 0.96, metalness: 0.0 }),
  );
  const seabedFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2600, 2600, 1, 1)),
    seabedSandMat,
  );
  seabedFloor.rotation.x = -Math.PI / 2;
  seabedFloor.position.set(0, OCEAN_SEABED_Y - 0.18, 0);
  seabedFloor.receiveShadow = enableShadows;
  group.add(seabedFloor);

  const outerLandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c8252, roughness: 0.94 }),
  );
  const seawallEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x808790, roughness: 0.86 }),
  );
  const underwaterRockWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92 }),
  );

  // Collect all subterranean road & rail tunnel corridors so perimeter underwater cliff walls never block them
  const tunnelWallClearances: Rect2D[] = [];
  for (const t of ROAD_TUNNELS) {
    const hw = t.roadWidth * 0.5 + 2.2;
    if (t.axis === 'x') {
      tunnelWallClearances.push({
        minX: t.start,
        maxX: t.end,
        minZ: t.crossCenter - hw,
        maxZ: t.crossCenter + hw,
      });
    } else {
      tunnelWallClearances.push({
        minX: t.crossCenter - hw,
        maxX: t.crossCenter + hw,
        minZ: t.start,
        maxZ: t.end,
      });
    }
  }
  for (const line of RAIL_LINES) {
    for (const seg of line.tunnelSegments ?? []) {
      const hw = seg.halfWidth + 2.2;
      if (seg.axis === 'x') {
        tunnelWallClearances.push({
          minX: seg.start,
          maxX: seg.end,
          minZ: seg.crossCenter - hw,
          maxZ: seg.crossCenter + hw,
        });
      } else {
        tunnelWallClearances.push({
          minX: seg.crossCenter - hw,
          maxX: seg.crossCenter + hw,
          minZ: seg.start,
          maxZ: seg.end,
        });
      }
    }
  }

  // Island embankments under each city (cut out at road tunnel ramps & hollowed underground for MRT/road tunnels)
  for (const city of layout.cities) {
    const surfaceCutouts = getCitySurfaceCutouts(city);
    const slabOuter: Rect2D = {
      minX: city.landMinX - 2,
      maxX: city.landMaxX + 2,
      minZ: city.landMinZ - 2,
      maxZ: city.landMaxZ + 2,
    };
    for (const r of subtractRectsFromRect(slabOuter, surfaceCutouts)) {
      const rw = r.maxX - r.minX;
      const rd = r.maxZ - r.minZ;
      const islandSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, 0.9, rd)), seawallEdgeMat);
      islandSlab.position.set((r.minX + r.maxX) * 0.5, -0.49, (r.minZ + r.maxZ) * 0.5);
      islandSlab.receiveShadow = enableShadows;
      group.add(islandSlab);
    }

    const grassOuter: Rect2D = {
      minX: city.landMinX - 1.4,
      maxX: city.landMaxX + 1.4,
      minZ: city.landMinZ - 1.4,
      maxZ: city.landMaxZ + 1.4,
    };
    for (const r of subtractRectsFromRect(grassOuter, surfaceCutouts)) {
      const rw = r.maxX - r.minX;
      const rd = r.maxZ - r.minZ;
      const grassCap = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rw, rd)), outerLandMat);
      grassCap.rotation.x = -Math.PI / 2;
      grassCap.position.set((r.minX + r.maxX) * 0.5, -0.025, (r.minZ + r.maxZ) * 0.5);
      grassCap.receiveShadow = enableShadows;
      group.add(grassCap);
    }

    // Perimeter underwater cliff walls (4m thick borders, open hollow interior for underground road tunnels & MRT)
    const wallThick = 4.0;
    const minWX = city.landMinX - 1.2;
    const maxWX = city.landMaxX + 1.2;
    const minWZ = city.landMinZ - 1.2;
    const maxWZ = city.landMaxZ + 1.2;
    const borderWalls: Rect2D[] = [
      { minX: minWX, maxX: minWX + wallThick, minZ: minWZ, maxZ: maxWZ },
      { minX: maxWX - wallThick, maxX: maxWX, minZ: minWZ, maxZ: maxWZ },
      { minX: minWX + wallThick, maxX: maxWX - wallThick, minZ: minWZ, maxZ: minWZ + wallThick },
      { minX: minWX + wallThick, maxX: maxWX - wallThick, minZ: maxWZ - wallThick, maxZ: maxWZ },
    ];
    for (const wallStrip of borderWalls) {
      for (const r of subtractRectsFromRect(wallStrip, tunnelWallClearances)) {
        const rw = r.maxX - r.minX;
        const rd = r.maxZ - r.minZ;
        const deepWall = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(rw, 13.6, rd)),
          underwaterRockWallMat,
        );
        deepWall.position.set((r.minX + r.maxX) * 0.5, -7.5, (r.minZ + r.maxZ) * 0.5);
        group.add(deepWall);
      }
    }
  }

  // Pulau Cendekia & Pertahanan Island Foundation Slab, Turf & Underwater Seawalls
  {
    const ncm = NEW_CIVIC_MILITARY_ISLAND;
    const ncmW = ncm.maxX - ncm.minX;
    const ncmD = ncm.maxZ - ncm.minZ;
    const ncmSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ncmW + 4, 0.9, ncmD + 4)), seawallEdgeMat);
    ncmSlab.position.set(ncm.cx, -0.49, ncm.cz);
    ncmSlab.receiveShadow = enableShadows;
    const ncmGrass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ncmW + 2.4, ncmD + 2.4)), outerLandMat);
    ncmGrass.rotation.x = -Math.PI / 2;
    ncmGrass.position.set(ncm.cx, -0.025, ncm.cz);
    ncmGrass.receiveShadow = enableShadows;
    group.add(ncmSlab, ncmGrass);

    const wallThick = 4.0;
    const ncmBorders: Rect2D[] = [
      { minX: ncm.minX - 1.2, maxX: ncm.minX - 1.2 + wallThick, minZ: ncm.minZ - 1.2, maxZ: ncm.maxZ + 1.2 },
      { minX: ncm.maxX + 1.2 - wallThick, maxX: ncm.maxX + 1.2, minZ: ncm.minZ - 1.2, maxZ: ncm.maxZ + 1.2 },
      { minX: ncm.minX - 1.2 + wallThick, maxX: ncm.maxX + 1.2 - wallThick, minZ: ncm.minZ - 1.2, maxZ: ncm.minZ - 1.2 + wallThick },
      { minX: ncm.minX - 1.2 + wallThick, maxX: ncm.maxX + 1.2 - wallThick, minZ: ncm.maxZ + 1.2 - wallThick, maxZ: ncm.maxZ + 1.2 },
    ];
    for (const r of ncmBorders) {
      const deepWall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(r.maxX - r.minX, 13.6, r.maxZ - r.minZ)),
        underwaterRockWallMat,
      );
      deepWall.position.set((r.minX + r.maxX) * 0.5, -7.5, (r.minZ + r.maxZ) * 0.5);
      group.add(deepWall);
    }
  }

  // Far-West, Far-North & Far-South Horizon Parkland + Rolling Hills (clear of all 8 cities, bridges & airports)
  const westParkland = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(260, 1800)), outerLandMat);
  westParkland.rotation.x = -Math.PI / 2;
  westParkland.position.set(-760, -0.1, 120);
  group.add(westParkland);

  const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x42663f, roughness: 0.94 }));
  const hillGeo = trackGeo(
    new THREE.SphereGeometry(48, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
  );
  const hillCoords: Array<[number, number, number, number]> = [
    [-660, -280, 1.8, 0.5],
    [-680, -60, 1.9, 0.56],
    [-655, 140, 1.7, 0.48],
    [-670, 380, 1.8, 0.5],
    [-120, -475, 1.7, 0.44],
    [85, -480, 1.6, 0.42],
    [320, -475, 1.6, 0.4],
    [590, -140, 1.7, 0.44],
    [595, 150, 1.6, 0.42],
    [-110, 725, 1.7, 0.45],
    [105, 730, 1.6, 0.42],
  ];
  for (const [hx, hz, sx, sy] of hillCoords) {
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(hx, -0.35, hz);
    hill.scale.set(sx, sy, sx * 1.15);
    group.add(hill);
  }

  // Distant Harbor Lighthouse (clear of tunnel_east_emerald corridor and Geo Terminal plaza)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(188, -0.4, -68);
  const lhSubBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 13.5, 14.0, 10)),
    underwaterRockWallMat,
  );
  lhSubBase.position.y = -6.5;
  const lhRock = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(7, 10, 3.2, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x6c7278, roughness: 0.92 })),
  );
  lhRock.position.y = 1.4;
  const lhTower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.4, 2.2, 16, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.65 })),
  );
  lhTower.position.y = 10.5;
  const lhBeacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 2.2, 12)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb83a2d,
        emissive: 0xffd27d,
        emissiveIntensity: 0.8,
      }),
    ),
  );
  lhBeacon.position.y = 19.2;
  lhGroup.add(lhSubBase, lhRock, lhTower, lhBeacon);
  group.add(lhGroup);

  // 2B. Outer Decorative Skyline Silhouette (far west, north & south outer horizons)
  const distBuildingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      map: textures.buildingWindowMap,
      emissive: 0xffd796,
      emissiveMap: textures.buildingWindowMap,
      emissiveIntensity: 0.12,
      roughness: 0.55,
      metalness: 0.22,
    }),
  );
  buildingWindowMats.push(distBuildingMat);

  const outerTowers: Array<[number, number, number, number, number]> = [
    [-610, -160, 16, 16, 44],
    [-620, -40, 18, 18, 58],
    [-612, 85, 16, 16, 38],
    [-618, 220, 16, 16, 34],
    [-62, -445, 16, 16, 48],
    [18, -450, 18, 16, 62],
    [96, -445, 14, 14, 38],
    [-58, 700, 16, 15, 44],
    [28, 706, 18, 16, 54],
    [92, 698, 14, 14, 38],
  ];
  for (const [ox, oz, ow, od, oh] of outerTowers) {
    const tMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ow, oh, od)), distBuildingMat);
    tMesh.position.set(ox, oh * 0.5 - 0.1, oz);
    group.add(tMesh);
  }

  // 2C. International Airports (Tarmac Aprons, Runways, Connectors, Ribbed Hangars, Lathe ATC Towers, Swept-Wing Gate Jets)
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.asphaltMap,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const apronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.88 }));
  const runwayStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const hangarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55, metalness: 0.42 }));
  const atcShaftMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdbe2e8, roughness: 0.48, metalness: 0.15 }));
  const atcCabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.62,
    }),
  );
  const atcRadarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xfef08a, emissiveIntensity: 0.55 }),
  );
  const aircraftLib = createAircraftAssetLibrary(textures.asphaltMap.anisotropy || 4);
  const standBayMarkMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const boardingBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    }),
  );
  const atcRadars: THREE.Mesh[] = [];
  const atcShaftProfile = [
    new THREE.Vector2(3.1, 0),
    new THREE.Vector2(2.7, 2.2),
    new THREE.Vector2(1.9, 5.5),
    new THREE.Vector2(1.55, 14.5),
    new THREE.Vector2(2.05, 19.8),
    new THREE.Vector2(2.85, 22.0),
  ];
  const sharedAtcShaftGeo = trackGeo(new THREE.LatheGeometry(atcShaftProfile, 12));

  layout.airports.forEach((ap, apIdx) => {
    const apW = ap.apronMaxX - ap.apronMinX;
    const apD = ap.apronMaxZ - ap.apronMinZ;
    const apCx = (ap.apronMinX + ap.apronMaxX) * 0.5;
    const apCz = (ap.apronMinZ + ap.apronMaxZ) * 0.5;

    // Concrete reclamation slab beneath airport apron so it sits cleanly above ocean
    const apFoundation = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(apW + 6, 0.9, apD + 6)),
      seawallEdgeMat,
    );
    apFoundation.position.set(apCx, -0.47, apCz);
    apFoundation.receiveShadow = enableShadows;
    group.add(apFoundation);

    const apron = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(apW, apD)), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(apCx, 0.02, apCz);
    apron.receiveShadow = enableShadows;
    group.add(apron);

    // Connector roads linking airport apron cleanly to host city grid
    for (const cr of ap.connectorRects) {
      const cw = cr.maxX - cr.minX;
      const cd = cr.maxZ - cr.minZ;
      const ccx = (cr.minX + cr.maxX) * 0.5;
      const ccz = (cr.minZ + cr.maxZ) * 0.5;
      const roadSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw + 1.5, 0.85, cd + 1.5)), seawallEdgeMat);
      roadSlab.position.set(ccx, -0.44, ccz);
      const roadTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cw, cd)), roadMat);
      roadTop.rotation.x = -Math.PI / 2;
      roadTop.position.set(ccx, 0.015, ccz);
      roadTop.receiveShadow = enableShadows;
      group.add(roadSlab, roadTop);
    }

    // Runway centerline dashes & threshold stripes
    const rLen = ap.runwayEndX - ap.runwayStartX;
    const rMidX = (ap.runwayStartX + ap.runwayEndX) * 0.5;
    for (let rx = -rLen * 0.44; rx <= rLen * 0.44; rx += 9) {
      const dash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 0.48)), runwayStripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(rMidX + rx, 0.05, ap.runwayZ);
      group.add(dash);
    }
    for (let tz = -4; tz <= 4; tz += 2) {
      const th1 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 0.65)), runwayStripeMat);
      th1.rotation.x = -Math.PI / 2;
      th1.position.set(ap.runwayStartX + 4, 0.05, ap.runwayZ + tz);
      const th2 = th1.clone();
      th2.position.x = ap.runwayEndX - 4;
      group.add(th1, th2);
    }

    // Align ATC & Hangar to the enterable terminal BuildingSpec (terminal itself is rendered by buildUrbanBuilding)
    const term = layout.buildings.find((b) => b.id === ap.terminalBuildingId);
    const atcX = term ? term.x - 28 : ap.centerX - 34;
    const atcZ = term ? term.z : ap.centerZ - 16;
    const hangarX = term ? term.x + 40 : ap.centerX + 34;
    const hangarZ = term ? term.z + 2 : ap.centerZ - 14;

    const hangarGroup = new THREE.Group();
    hangarGroup.position.set(hangarX, 0, hangarZ);
    const hangar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(9, 9, 22, 16, 1, false, 0, Math.PI)),
      hangarMat,
    );
    hangar.rotation.z = Math.PI * 0.5;
    hangar.castShadow = enableShadows;
    hangarGroup.add(hangar);
    const ribGeo = trackGeo(new THREE.TorusGeometry(9.12, 0.22, 6, 18, Math.PI));
    for (const rx of [-8.5, 0, 8.5]) {
      const rib = new THREE.Mesh(ribGeo, atcCabMat);
      rib.rotation.y = Math.PI * 0.5;
      rib.position.x = rx;
      hangarGroup.add(rib);
    }
    group.add(hangarGroup);

    const atcShaft = new THREE.Mesh(sharedAtcShaftGeo, atcShaftMat);
    atcShaft.position.set(atcX, 0, atcZ);
    atcShaft.castShadow = enableShadows;
    const atcCab = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 2.85, 4.0, 12)), atcCabMat);
    atcCab.position.set(atcX, 24.0, atcZ);
    const atcCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 4.4, 1.4, 12)), atcShaftMat);
    atcCap.position.set(atcX, 26.6, atcZ);
    const atcRadar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.72, 0.48)), atcRadarMat);
    atcRadar.position.set(atcX, 27.9, atcZ);
    atcRadars.push(atcRadar);
    group.add(atcShaft, atcCab, atcCap, atcRadar);

    // Multiple Realistic Aircraft Parked Across Airport Apron Bays (Widebody, BizJet, Turboprop, Cessna)
    const stands = computeAirportAircraftStands(ap, layout.buildings, layout.colliders, apIdx);
    const standCenterLineGeo = trackGeo(new THREE.PlaneGeometry(0.28, 12.5));
    const standStopBarGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.28));

    for (const stand of stands) {
      const rig = aircraftLib.buildAircraft({
        kind: stand.kind,
        liveryIndex: stand.liveryIndex,
        includeLandingGear: true,
        includeContactShadow: true,
        castShadow: enableShadows,
        scale: stand.scale,
      });
      rig.root.position.set(stand.x, 0.02, stand.z);
      rig.root.rotation.y = stand.rotY;
      group.add(rig.root);

      // Yellow apron lead-in centerline + nose-wheel stop T-bar
      const bayMarkGroup = new THREE.Group();
      bayMarkGroup.position.set(stand.x, 0.038, stand.z);
      bayMarkGroup.rotation.y = stand.rotY;
      const bayCenter = new THREE.Mesh(standCenterLineGeo, standBayMarkMat);
      bayCenter.rotation.x = -Math.PI * 0.5;
      bayCenter.scale.set(1, stand.length / 12.5, 1);
      const bayStopBar = new THREE.Mesh(standStopBarGeo, standBayMarkMat);
      bayStopBar.rotation.x = -Math.PI * 0.5;
      bayStopBar.position.z = -stand.length * 0.34;
      bayMarkGroup.add(bayCenter, bayStopBar);
      group.add(bayMarkGroup);
    }

    const boardingRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(4.8, 5.4, 24)),
      boardingBeaconMat,
    );
    boardingRing.rotation.x = -Math.PI / 2;
    boardingRing.position.set(ap.gateJetX, 0.05, ap.gateJetZ);
    group.add(boardingRing);
  });

  // 2D. Intercity Suspension Bridges (Grand Harbor East Bridge + Northern Aero Skyway Bridge)
  const bridgeAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f353d,
      map: textures.asphaltMap,
      roughness: 0.86,
    }),
  );
  const bridgeConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.72, metalness: 0.1 }),
  );
  const bridgeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.34, metalness: 0.74 }),
  );

  for (const br of layout.bridges) {
    const segCount = 16;
    const spanLen = br.end - br.start;
    const segStep = spanLen / segCount;
    const isX = br.axis === 'x';
    const cableMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: br.cableColor,
        emissive: br.cableColor,
        emissiveIntensity: 0.25,
        roughness: 0.3,
        metalness: 0.65,
      }),
    );

    for (let s = 0; s < segCount; s++) {
      const a0 = br.start + s * segStep;
      const a1 = br.start + (s + 1) * segStep;
      const aMid = (a0 + a1) * 0.5;
      const y0 = getSingleBridgeHeight(a0, br);
      const y1 = getSingleBridgeHeight(a1, br);
      const yMid = (y0 + y1) * 0.5;
      const segLength = Math.hypot(segStep, y1 - y0) + 0.12;
      const slope = Math.atan2(y1 - y0, segStep);

      const segGroup = new THREE.Group();
      if (isX) {
        segGroup.position.set(aMid, yMid, br.crossCenter);
        segGroup.rotation.z = slope;
      } else {
        segGroup.position.set(br.crossCenter, yMid, aMid);
        segGroup.rotation.x = -slope;
      }

      const roadDeck = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            isX ? segLength : br.roadWidth,
            0.35,
            isX ? br.roadWidth : segLength,
          ),
        ),
        bridgeAsphaltMat,
      );
      roadDeck.position.y = -0.175;
      roadDeck.receiveShadow = enableShadows;
      segGroup.add(roadDeck);

      // Center yellow dashed strip
      const dash = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isX ? segLength * 0.55 : 0.22, 0.03, isX ? 0.22 : segLength * 0.55)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b23a, roughness: 0.7 })),
      );
      dash.position.y = 0.02;
      segGroup.add(dash);

      // Raised twin pedestrian walkways + outer steel guardrails
      for (const side of [-1, 1]) {
        const swOffset = side * (br.roadWidth * 0.5 + br.sidewalkWidth * 0.5);
        const swMesh = new THREE.Mesh(
          trackGeo(
            new THREE.BoxGeometry(
              isX ? segLength : br.sidewalkWidth,
              0.38,
              isX ? br.sidewalkWidth : segLength,
            ),
          ),
          bridgeConcreteMat,
        );
        swMesh.position.set(isX ? 0 : swOffset, 0.02, isX ? swOffset : 0);
        swMesh.receiveShadow = enableShadows;
        segGroup.add(swMesh);

        const railOffset = side * (br.roadWidth * 0.5 + br.sidewalkWidth - 0.14);
        const railBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(isX ? segLength : 0.16, 1.05, isX ? 0.16 : segLength)),
          bridgeSteelMat,
        );
        railBar.position.set(isX ? 0 : railOffset, 0.65, isX ? railOffset : 0);
        segGroup.add(railBar);
      }

      group.add(segGroup);
    }

    // Twin suspension pylons + pier foundations + main cables
    const towerHalfSpan = br.roadWidth * 0.5 + br.sidewalkWidth + 0.5;
    const towerHeight = br.deckHeight + 21;
    const pylonGeo = trackGeo(new THREE.BoxGeometry(1.6, towerHeight + 15.5, 1.6));
    const crossBeamGeo = trackGeo(
      new THREE.BoxGeometry(
        isX ? 1.4 : towerHalfSpan * 2 + 1.4,
        1.4,
        isX ? towerHalfSpan * 2 + 1.4 : 1.4,
      ),
    );
    const beaconGeo = trackGeo(new THREE.SphereGeometry(0.42, 8, 8));

    for (const tp of br.towerPositions) {
      const tg = new THREE.Group();
      tg.position.set(isX ? tp : br.crossCenter, 0, isX ? br.crossCenter : tp);

      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(pylonGeo, bridgeConcreteMat);
        pylon.position.set(
          isX ? 0 : side * towerHalfSpan,
          (towerHeight - 14.5) * 0.5,
          isX ? side * towerHalfSpan : 0,
        );
        pylon.castShadow = enableShadows;
        tg.add(pylon);

        const beacon = new THREE.Mesh(beaconGeo, cableMat);
        beacon.position.set(
          isX ? 0 : side * towerHalfSpan,
          towerHeight + 0.35,
          isX ? side * towerHalfSpan : 0,
        );
        tg.add(beacon);
      }

      for (const by of [towerHeight * 0.58, towerHeight - 1.6]) {
        const crossBeam = new THREE.Mesh(crossBeamGeo, bridgeConcreteMat);
        crossBeam.position.y = by;
        tg.add(crossBeam);
      }

      group.add(tg);
    }

    // Parabolic main suspension cables & vertical hanger rods
    const cablePts = 14;
    const t0 = br.towerPositions[0];
    const t1 = br.towerPositions[1];
    const getCableY = (pos: number): number => {
      if (pos <= t0) {
        const u = (pos - br.start) / Math.max(1, t0 - br.start);
        return br.deckHeight + 1.2 + Math.pow(u, 1.45) * (towerHeight - br.deckHeight - 1.5);
      }
      if (pos >= t1) {
        const u = (br.end - pos) / Math.max(1, br.end - t1);
        return br.deckHeight + 1.2 + Math.pow(u, 1.45) * (towerHeight - br.deckHeight - 1.5);
      }
      const midT = (pos - t0) / Math.max(1, t1 - t0);
      const sag = Math.sin(midT * Math.PI) * 11.5;
      return towerHeight - 0.3 - sag;
    };

    for (const side of [-1, 1]) {
      const lateral = side * towerHalfSpan;
      for (let c = 0; c < cablePts; c++) {
        const p0 = br.start + (c / cablePts) * spanLen;
        const p1 = br.start + ((c + 1) / cablePts) * spanLen;
        const cy0 = getCableY(p0);
        const cy1 = getCableY(p1);
        const pMid = (p0 + p1) * 0.5;
        const cyMid = (cy0 + cy1) * 0.5;
        const cLen = Math.hypot(p1 - p0, cy1 - cy0) + 0.08;
        const cSlope = Math.atan2(cy1 - cy0, p1 - p0);

        const seg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, cLen, 6)), cableMat);
        if (isX) {
          seg.position.set(pMid, cyMid, br.crossCenter + lateral);
          seg.rotation.z = Math.PI * 0.5 + cSlope;
        } else {
          seg.position.set(br.crossCenter + lateral, cyMid, pMid);
          seg.rotation.x = Math.PI * 0.5 - cSlope;
        }
        group.add(seg);

        if (c > 0 && c < cablePts) {
          const deckY = getSingleBridgeHeight(p0, br);
          const rodH = Math.max(0.5, cy0 - deckY);
          const rod = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.05, 0.05, rodH, 5)),
            bridgeSteelMat,
          );
          rod.position.set(
            isX ? p0 : br.crossCenter + lateral,
            deckY + rodH * 0.5,
            isX ? br.crossCenter + lateral : p0,
          );
          group.add(rod);
        }
      }
    }
  }

  // Bay Ocean Ships (Cargo Freighter near Harbor + 3 Animated Coastal Sailboats, positioned clear of bridges)
  const cargoShip = new THREE.Group();
  cargoShip.position.set(188, -0.1, -30);
  cargoShip.rotation.y = Math.PI * 0.5;
  const hullMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.5, 4.0, 36)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.7 })),
  );
  hullMesh.position.y = 1.4;
  const deckBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.5, 6.2, 6.5)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })),
  );
  deckBridge.position.set(0, 6.2, -12);
  cargoShip.add(hullMesh, deckBridge);
  const cargoColors = [0xd97706, 0x0284c7, 0x16a34a, 0xdc2626];
  for (let row = 0; row < 3; row++) {
    const cBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.4, 2.4, 6.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: cargoColors[row % cargoColors.length], roughness: 0.65 })),
    );
    cBox.position.set(0, 4.6, -2 + row * 7.2);
    cargoShip.add(cBox);
  }
  group.add(cargoShip);

  const sailboats: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const boatCoords: Array<[number, number, number, number]> = [
    [146, 26, 0.4, 0xef4444],
    [182, 58, -0.6, 0x0ea5e9],
    [194, -54, 0.9, 0xf59e0b],
    [142, 224, -0.4, 0xf97316],
    [-152, 206, 0.7, 0xeab308],
  ];
  for (let i = 0; i < boatCoords.length; i++) {
    const [bx, bz, yaw, accentCol] = boatCoords[i];
    const sb = new THREE.Group();
    sb.position.set(bx, -0.22, bz);
    sb.rotation.y = yaw;
    const sHull = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 0.9, 6.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })),
    );
    const sStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.18, 0.25, 6.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.45 })),
    );
    sStripe.position.y = 0.25;
    const sMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 6.8, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.3 })),
    );
    sMast.position.y = 3.5;
    const sSail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 5.2, 3.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 })),
    );
    sSail.position.set(0, 3.6, 1.3);
    sb.add(sHull, sStripe, sMast, sSail);
    group.add(sb);
    sailboats.push({ group: sb, baseY: -0.22, phase: i * 1.9 });
  }

  // 3. Multi-City Asphalt Road Bases (y = 0) + Markings + Crosswalks (with cutouts for tunnel ramps)
  for (const city of layout.cities) {
    const w = city.landMaxX - city.landMinX;
    const d = city.landMaxZ - city.landMinZ;
    const surfaceCutouts = getCitySurfaceCutouts(city);
    const roadOuter: Rect2D = {
      minX: city.landMinX,
      maxX: city.landMaxX,
      minZ: city.landMinZ,
      maxZ: city.landMaxZ,
    };
    for (const r of subtractRectsFromRect(roadOuter, surfaceCutouts)) {
      const rw = r.maxX - r.minX;
      const rd = r.maxZ - r.minZ;
      const geo = trackGeo(new THREE.PlaneGeometry(rw, rd));
      const uvAttr = geo.attributes.uv;
      if (uvAttr) {
        const sx = rw / Math.max(1, w);
        const sy = rd / Math.max(1, d);
        for (let i = 0; i < uvAttr.count; i++) {
          uvAttr.setXY(i, uvAttr.getX(i) * sx, uvAttr.getY(i) * sy);
        }
        uvAttr.needsUpdate = true;
      }
      const cityAsphalt = new THREE.Mesh(geo, roadMat);
      cityAsphalt.rotation.x = -Math.PI / 2;
      cityAsphalt.position.set((r.minX + r.maxX) * 0.5, 0.005, (r.minZ + r.maxZ) * 0.5);
      cityAsphalt.receiveShadow = enableShadows;
      group.add(cityAsphalt);
    }
  }

  // Pulau Cendekia & Pertahanan Internal Asphalt Road Base & Raised Sidewalk Aprons
  {
    const ncm = NEW_CIVIC_MILITARY_ISLAND;
    const ncmW = ncm.maxX - ncm.minX;
    const ncmD = ncm.maxZ - ncm.minZ;
    const ncmAsph = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ncmW, ncmD)), roadMat);
    ncmAsph.rotation.x = -Math.PI / 2;
    ncmAsph.position.set(ncm.cx, 0.005, ncm.cz);
    ncmAsph.receiveShadow = enableShadows;
    group.add(ncmAsph);

    const ncmBaseCurbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb6bbc2, roughness: 0.88 }));
    const ncmMilZoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4938, roughness: 0.9 }));
    const ncmEduZoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3c6b48, roughness: 0.88 }));
    const blocksNcm: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; mat: THREE.Material }> = [
      { minX: -390, maxX: -369, minZ: 137, maxZ: 150, mat: ncmMilZoneMat },
      { minX: -359, maxX: -331, minZ: 137, maxZ: 150, mat: ncmMilZoneMat },
      { minX: -321, maxX: -293, minZ: 137, maxZ: 150, mat: ncmEduZoneMat },
      { minX: -390, maxX: -369, minZ: 160, maxZ: 185, mat: ncmMilZoneMat },
      { minX: -359, maxX: -331, minZ: 160, maxZ: 185, mat: ncmBaseCurbMat },
      { minX: -321, maxX: -293, minZ: 160, maxZ: 185, mat: ncmEduZoneMat },
      { minX: -390, maxX: -369, minZ: 195, maxZ: 220, mat: ncmMilZoneMat },
      { minX: -359, maxX: -331, minZ: 195, maxZ: 220, mat: ncmBaseCurbMat },
      { minX: -321, maxX: -293, minZ: 195, maxZ: 220, mat: ncmEduZoneMat },
      { minX: -359, maxX: -331, minZ: 230, maxZ: 243, mat: ncmMilZoneMat },
      { minX: -321, maxX: -293, minZ: 230, maxZ: 243, mat: ncmEduZoneMat },
    ];
    for (const blk of blocksNcm) {
      const bw = blk.maxX - blk.minX;
      const bd = blk.maxZ - blk.minZ;
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, ncm.groundY + 0.04, bd)), blk.mat);
      slab.position.set((blk.minX + blk.maxX) * 0.5, (ncm.groundY - 0.04) * 0.5, (blk.minZ + blk.maxZ) * 0.5);
      slab.receiveShadow = enableShadows;
      group.add(slab);
    }

    // Cendekia East Zoo Road Connector (x=-288..-274, z=135.5..142.5) & Golden-Zoo Junction Pier
    const czc = CENDEKIA_ZOO_CONNECTOR;
    const czcAsph = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(czc.maxX - czc.minX, 0.06, czc.maxZ - czc.minZ)),
      roadMat,
    );
    czcAsph.position.set((czc.minX + czc.maxX) * 0.5, 0.02, (czc.minZ + czc.maxZ) * 0.5);
    czcAsph.receiveShadow = enableShadows;
    group.add(czcAsph);

    const gjp = GOLDEN_ZOO_JUNCTION_PIER;
    const gjpW = gjp.maxX - gjp.minX;
    const gjpD = gjp.maxZ - gjp.minZ;
    const gjpCx = (gjp.minX + gjp.maxX) * 0.5;
    const gjpCz = (gjp.minZ + gjp.maxZ) * 0.5;
    const gjpDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gjpW, 0.44, gjpD)), bridgeConcreteMat);
    gjpDeck.position.set(gjpCx, gjp.y - 0.22, gjpCz);
    gjpDeck.receiveShadow = enableShadows;
    const gjpTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gjpW - 0.8, 0.05, gjpD - 0.8)), bridgeAsphaltMat);
    gjpTop.position.set(gjpCx, gjp.y - 0.01, gjpCz);
    gjpTop.receiveShadow = enableShadows;
    group.add(gjpDeck, gjpTop);
    const pierPileGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.5, 4.8, 10));
    for (const px of [gjp.minX + 1.8, gjp.maxX - 1.8]) {
      for (const pz of [gjp.minZ + 1.8, gjp.maxZ - 1.8]) {
        const pile = new THREE.Mesh(pierPileGeo, seawallEdgeMat);
        pile.position.set(px, -2.2, pz);
        group.add(pile);
      }
    }
  }

  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0ece1,
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const yellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b23a,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const dashGeo = trackGeo(new THREE.PlaneGeometry(0.24, 2.8));
  const dashMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  const cwGeo = trackGeo(new THREE.PlaneGeometry(0.65, 2.8));
  const cwMatrices: THREE.Matrix4[] = [];

  for (const city of layout.cities) {
    const minX = city.roadCentersX[0] - 4;
    const maxX = city.roadCentersX[city.roadCentersX.length - 1] + 4;
    const minZ = city.roadCentersZ[0] - 4;
    const maxZ = city.roadCentersZ[city.roadCentersZ.length - 1] + 4;
    const cityCutouts = getCitySurfaceCutouts(city);
    const inCutout = (px: number, pz: number) =>
      cityCutouts.some(
        (c) => px >= c.minX - 1.6 && px <= c.maxX + 1.6 && pz >= c.minZ - 1.6 && pz <= c.maxZ + 1.6,
      );

    for (const rcx of city.roadCentersX) {
      for (let pos = minZ; pos <= maxZ; pos += 6.0) {
        if (city.roadCentersZ.some((ic) => Math.abs(pos - ic) < 6.2)) continue;
        if (inCutout(rcx, pos)) continue;
        dummy.position.set(rcx, 0.025, pos);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashMatrices.push(dummy.matrix.clone());
      }
    }
    for (const rcz of city.roadCentersZ) {
      for (let pos = minX; pos <= maxX; pos += 6.0) {
        if (city.roadCentersX.some((ic) => Math.abs(pos - ic) < 6.2)) continue;
        if (inCutout(pos, rcz)) continue;
        dummy.position.set(pos, 0.025, rcz);
        dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashMatrices.push(dummy.matrix.clone());
      }
    }
    for (const rx of city.roadCentersX) {
      for (const rz of city.roadCentersZ) {
        for (let s = -3.4; s <= 3.4; s += 1.36) {
          for (const side of [-1, 1]) {
            dummy.position.set(rx + s, 0.028, rz + side * 6.5);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.updateMatrix();
            cwMatrices.push(dummy.matrix.clone());

            dummy.position.set(rx + side * 6.5, 0.028, rz + s);
            dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
            dummy.updateMatrix();
            cwMatrices.push(dummy.matrix.clone());
          }
        }
      }
    }
  }

  // Pulau Cendekia & Pertahanan road dashes & intersection crosswalks
  {
    const ncm = NEW_CIVIC_MILITARY_ISLAND;
    for (const rcx of ncm.roadCentersX) {
      for (let pos = ncm.minZ + 6; pos <= ncm.maxZ - 6; pos += 6.0) {
        if (ncm.roadCentersZ.some((ic) => Math.abs(pos - ic) < 6.2)) continue;
        dummy.position.set(rcx, 0.025, pos);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashMatrices.push(dummy.matrix.clone());
      }
    }
    for (const rcz of ncm.roadCentersZ) {
      for (let pos = ncm.minX + 6; pos <= ncm.maxX - 6; pos += 6.0) {
        if (ncm.roadCentersX.some((ic) => Math.abs(pos - ic) < 6.2)) continue;
        dummy.position.set(pos, 0.025, rcz);
        dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashMatrices.push(dummy.matrix.clone());
      }
    }
    for (const rx of ncm.roadCentersX) {
      for (const rz of ncm.roadCentersZ) {
        for (let s = -3.4; s <= 3.4; s += 1.36) {
          for (const side of [-1, 1]) {
            dummy.position.set(rx + s, 0.028, rz + side * 6.5);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.updateMatrix();
            cwMatrices.push(dummy.matrix.clone());

            dummy.position.set(rx + side * 6.5, 0.028, rz + s);
            dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
            dummy.updateMatrix();
            cwMatrices.push(dummy.matrix.clone());
          }
        }
      }
    }
  }

  const dashInst = new THREE.InstancedMesh(dashGeo, yellowLineMat, dashMatrices.length);
  dashMatrices.forEach((m, i) => dashInst.setMatrixAt(i, m));
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  group.add(dashInst);

  const cwInst = new THREE.InstancedMesh(cwGeo, stripeMat, cwMatrices.length);
  cwMatrices.forEach((m, i) => cwInst.setMatrixAt(i, m));
  cwInst.instanceMatrix.needsUpdate = true;
  cwInst.computeBoundingSphere();
  group.add(cwInst);

  // 4. Sidewalks, District Ground Pads, Parking Lots, Industrial Wharf & Coastal Sandy Beach + Pier
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sidewalkMap,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d949b, roughness: 0.88 }));
  const blockGeo = trackGeo(new THREE.BoxGeometry(32, layout.sidewalkHeight, 32));
  const parkGrassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.grassMap, roughness: 0.92 }),
  );
  const parkLawnGeo = trackGeo(new THREE.BoxGeometry(25.4, 0.03, 25.4));
  const parkPathGeoX = trackGeo(new THREE.BoxGeometry(26, 0.04, 3.2));
  const parkPathGeoZ = trackGeo(new THREE.BoxGeometry(3.2, 0.04, 26));
  const parkingAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4047, roughness: 0.9 }),
  );

  for (const b of layout.blocks) {
    const swMesh = new THREE.Mesh(blockGeo, [curbMat, curbMat, sidewalkMat, curbMat, curbMat, curbMat]);
    swMesh.position.set(b.cx, layout.sidewalkHeight * 0.5, b.cz);
    swMesh.receiveShadow = enableShadows;
    group.add(swMesh);

    if (b.type === 'residential_park') {
      const lawn = new THREE.Mesh(parkLawnGeo, parkGrassMat);
      lawn.position.set(b.cx, layout.sidewalkHeight + 0.015, b.cz);
      lawn.receiveShadow = enableShadows;
      group.add(lawn);

      const pathX = new THREE.Mesh(parkPathGeoX, sidewalkMat);
      pathX.position.set(b.cx, layout.sidewalkHeight + 0.025, b.cz);
      group.add(pathX);

      const pathZ = new THREE.Mesh(parkPathGeoZ, sidewalkMat);
      pathZ.position.set(b.cx, layout.sidewalkHeight + 0.025, b.cz);
      group.add(pathZ);
    } else if (b.type === 'downtown_parking' || b.type === 'downtown_mall') {
      // Paved asphalt parking bay pad + painted white stall lines
      const isLeft = b.cx < 0;
      const lotW = b.type === 'downtown_mall' ? 24 : 11.5;
      const lotD = b.type === 'downtown_mall' ? 8.5 : 24;
      const lotX = b.type === 'downtown_mall' ? b.cx : isLeft ? b.cx + 6.5 : b.cx - 6.5;
      const lotZ = b.type === 'downtown_mall' ? b.cz + 7.5 : b.cz;
      const lotPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(lotW, 0.025, lotD)),
        parkingAsphaltMat,
      );
      lotPad.position.set(lotX, layout.sidewalkHeight + 0.012, lotZ);
      lotPad.receiveShadow = enableShadows;
      group.add(lotPad);

      // White stall stripes
      const stallCount = 4;
      for (let s = 0; s < stallCount; s++) {
        const line = new THREE.Mesh(
          trackGeo(
            new THREE.PlaneGeometry(
              b.type === 'downtown_mall' ? 0.14 : 4.6,
              b.type === 'downtown_mall' ? 4.4 : 0.14,
            ),
          ),
          stripeMat,
        );
        line.rotation.x = -Math.PI / 2;
        if (b.type === 'downtown_mall') {
          line.position.set(lotX - 10 + s * 6, layout.sidewalkHeight + 0.032, lotZ);
        } else {
          line.position.set(lotX, layout.sidewalkHeight + 0.032, lotZ - 9 + s * 6.5);
        }
        group.add(line);
      }
    } else if (b.type === 'industrial_factory' || b.type === 'industrial_port') {
      const yardPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(25.5, 0.025, 25.5)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x6c7178, roughness: 0.9 })),
      );
      yardPad.position.set(b.cx, layout.sidewalkHeight + 0.012, b.cz);
      yardPad.receiveShadow = enableShadows;
      group.add(yardPad);
    } else if (b.type === 'golden_promenade') {
      const promPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(27.0, 0.03, 27.0)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xd9c7a6, roughness: 0.82 })),
      );
      promPad.position.set(b.cx, layout.sidewalkHeight + 0.015, b.cz);
      promPad.receiveShadow = enableShadows;
      group.add(promPad);
    }
  }

  // Harbor Industrial Wharf (x = 89..103.5, z = -86..-14) + Cross-Braced Gantry Cranes
  const wharfDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.2, 1.2, 74)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7d838a, roughness: 0.88 })),
  );
  wharfDeck.position.set(96.1, layout.sidewalkHeight - 0.6, -50);
  wharfDeck.receiveShadow = enableShadows;
  group.add(wharfDeck);

  // Concrete Seawall Skirt below Wharf down to Seabed
  const wharfWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.8, 13.6, 73.2)),
    underwaterRockWallMat,
  );
  wharfWall.position.set(96.1, -7.2, -50);
  group.add(wharfWall);

  const craneSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd16128, roughness: 0.42, metalness: 0.48 }),
  );
  const craneDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.72 }),
  );
  const craneCabMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.35 }),
  );
  const craneBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9 }),
  );
  for (const cz of [-68, -34]) {
    const crane = new THREE.Group();
    crane.position.set(101.2, layout.sidewalkHeight, cz);
    const legGeo = trackGeo(new THREE.BoxGeometry(0.62, 13.5, 0.62));
    for (const lx of [-2.2, 2.2]) {
      for (const lz of [-2.8, 2.8]) {
        const leg = new THREE.Mesh(legGeo, craneSteelMat);
        leg.position.set(lx, 6.75, lz);
        leg.castShadow = enableShadows;
        crane.add(leg);
      }
      // Diagonal Cross-Brace Struts along crane portals
      const braceA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 7.2)), craneDarkMat);
      braceA.position.set(lx, 6.8, 0);
      braceA.rotation.x = 0.72;
      const braceB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 7.2)), craneDarkMat);
      braceB.position.set(lx, 6.8, 0);
      braceB.rotation.x = -0.72;
      crane.add(braceA, braceB);
    }
    // Cross-Tie Beams & Overhead Girder Boom + Hoist Trolley & Container Spreader
    const crossTie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.5, 6.2)), craneSteelMat);
    crossTie.position.set(0, 12.6, 0);
    const boom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.5, 1.05, 1.5)), craneSteelMat);
    boom.position.set(3.8, 13.8, 0);
    boom.castShadow = enableShadows;
    const apex = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.4, 4.2, 6)), craneSteelMat);
    apex.position.set(-0.5, 16.0, 0);
    const stayF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.2, 0.14, 0.14)), craneDarkMat);
    stayF.position.set(4.8, 15.8, 0);
    stayF.rotation.z = -0.34;
    const trolley = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.65, 1.9)), craneDarkMat);
    trolley.position.set(8.6, 13.0, 0);
    const hoistCable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 6)), craneDarkMat);
    hoistCable.position.set(8.6, 10.6, 0);
    const spreader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.35, 3.6)), craneBeaconMat);
    spreader.position.set(8.6, 8.3, 0);
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.8, 2.2)), craneCabMat);
    cab.position.set(1.5, 12.4, 0);
    const tipBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 8)), craneBeaconMat);
    tipBeacon.position.set(13.8, 14.5, 0);
    crane.add(crossTie, boom, apex, stayF, trolley, hoistCable, spreader, cab, tipBeacon);
    group.add(crane);
  }

  // Harbor Terminal Penumpang Pelabuhan Nusantara (x = 96.4, z = -21.0, matches harbor_ferry_terminal collider)
  {
    const ferryTerm = new THREE.Group();
    ferryTerm.position.set(96.4, layout.sidewalkHeight, -21.0);

    const termPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.4, 0.24, 8.6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 })),
    );
    termPlinth.position.y = 0.12;
    termPlinth.receiveShadow = enableShadows;

    const lobbyCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.0, 3.5, 7.2)),
      trackMat(new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.42,
        roughness: 0.35,
      })),
    );
    lobbyCore.position.y = 1.95;

    const glassHall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.65, 3.6, 7.8)),
      trackMat(new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.52,
        roughness: 0.14,
        metalness: 0.58,
      })),
    );
    glassHall.position.y = 2.0;

    // Curtain-wall Steel Mullions
    for (const mz of [-3.7, -1.85, 0, 1.85, 3.7]) {
      for (const mx of [-2.35, 2.35]) {
        const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.75, 0.18)), craneDarkMat);
        mullion.position.set(mx, 2.0, mz);
        mullion.castShadow = enableShadows;
        ferryTerm.add(mullion);
      }
    }

    // Wave-Curved Maritime Canopy Roof (Extruded dual wave along X, spanning Z)
    const waveShape = new THREE.Shape();
    waveShape.moveTo(-4.7, 3.85);
    waveShape.quadraticCurveTo(-2.35, 4.95, 0, 4.15);
    waveShape.quadraticCurveTo(2.35, 3.45, 4.7, 4.45);
    waveShape.lineTo(4.7, 4.72);
    waveShape.quadraticCurveTo(2.35, 3.72, 0, 4.42);
    waveShape.quadraticCurveTo(-2.35, 5.22, -4.7, 4.12);
    waveShape.closePath();
    const waveGeo = trackGeo(
      new THREE.ExtrudeGeometry(waveShape, { depth: 6.4, bevelEnabled: false, curveSegments: 14 }),
    );
    waveGeo.rotateY(Math.PI * 0.5);
    waveGeo.translate(-3.2, 0, 0);
    const waveRoof = new THREE.Mesh(
      waveGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.25 })),
    );
    waveRoof.castShadow = enableShadows;

    // Maritime Navigation Beacon Mast & Illuminated Harbor Sign
    const mastPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 2.4, 8)), craneDarkMat);
    mastPole.position.set(0, 5.6, -2.8);
    const mastLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 10)), craneBeaconMat);
    mastLight.position.set(0, 6.85, -2.8);

    const hCanvas = document.createElement('canvas');
    hCanvas.width = 512;
    hCanvas.height = 128;
    const hCtx = hCanvas.getContext('2d');
    if (hCtx) {
      hCtx.fillStyle = '#0c4a6e';
      hCtx.fillRect(0, 0, 512, 128);
      hCtx.fillStyle = '#38bdf8';
      hCtx.fillRect(0, 0, 512, 12);
      hCtx.fillRect(0, 116, 512, 12);
      hCtx.fillStyle = '#f8fafc';
      hCtx.font = 'bold 30px sans-serif';
      hCtx.textAlign = 'center';
      hCtx.textBaseline = 'middle';
      hCtx.fillText('PELABUHAN NUSANTARA', 256, 48);
      hCtx.fillStyle = '#bae6fd';
      hCtx.font = 'bold 20px sans-serif';
      hCtx.fillText('TERMINAL PENUMPANG & DERMAGA FERI', 256, 90);
    }
    const hTex = trackTex(new THREE.CanvasTexture(hCanvas));
    hTex.colorSpace = THREE.SRGBColorSpace;
    const hSignMat = trackMat(new THREE.MeshBasicMaterial({ map: hTex, side: THREE.DoubleSide }));
    const hSignW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 1.12)), hSignMat);
    hSignW.position.set(-2.55, 3.26, 0);
    hSignW.rotation.y = -Math.PI * 0.5;
    const hSignE = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 1.12)), hSignMat);
    hSignE.position.set(2.55, 3.26, 0);
    hSignE.rotation.y = Math.PI * 0.5;

    ferryTerm.add(termPlinth, lobbyCore, glassHall, waveRoof, mastPole, mastLight, hSignW, hSignE);
    group.add(ferryTerm);
  }

  // Harbor Ferry Boarding Pontoon (x = 103..109.5, z = -25..-17) + Moored 3D Passenger Ferry Ship
  {
    const pontoonGroup = new THREE.Group();
    const pontoonDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.4, 0.36, 7.8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 })),
    );
    pontoonDeck.position.set(106.3, layout.sidewalkHeight - 0.16, -21.0);
    pontoonDeck.receiveShadow = enableShadows;
    pontoonGroup.add(pontoonDeck);

    const pontoonPilings = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 14.5, 8));
    for (const px of [104.2, 108.8]) {
      for (const pz of [-24.4, -17.6]) {
        const pile = new THREE.Mesh(pontoonPilings, craneDarkMat);
        pile.position.set(px, -6.5, pz);
        const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.55, 8)), craneBeaconMat);
        bollard.position.set(px, layout.sidewalkHeight + 0.28, pz);
        pontoonGroup.add(pile, bollard);
      }
    }
    group.add(pontoonGroup);

    // Moored 3D Kapal Feri Penumpang at x = 113.8, z = -21.0
    const ferryShip = new THREE.Group();
    ferryShip.position.set(113.8, WATER_SURFACE_Y + 0.1, -21.0);
    const fHullMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.25 }));
    const fWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.15 }));
    const fOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
    const fGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.6,
      }),
    );

    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 1.5, 16.0)), fHullMat);
    hull.position.y = 0.55;
    hull.castShadow = enableShadows;
    const bow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.35, 3.4, 4)), fHullMat);
    bow.rotation.x = Math.PI * 0.5;
    bow.rotation.z = Math.PI * 0.25;
    bow.scale.set(1.0, 1.0, 0.45);
    bow.position.set(0, 0.65, -9.2);
    const hullStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.7, 0.28, 16.1)), fOrangeMat);
    hullStripe.position.y = 1.25;
    const mainCabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 1.85, 11.4)), fWhiteMat);
    mainCabin.position.set(0, 2.2, 0.4);
    mainCabin.castShadow = enableShadows;
    const cabinWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.08, 0.68, 9.6)), fGlassMat);
    cabinWin.position.set(0, 2.35, 0.4);
    const upperDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.45, 7.6)), fWhiteMat);
    upperDeck.position.set(0, 3.85, -0.6);
    const bridgeWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.62, 2.4)), fGlassMat);
    bridgeWin.position.set(0, 3.95, -3.3);
    const funnel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.52, 1.8, 10)), fOrangeMat);
    funnel.position.set(0, 5.1, 2.1);
    const radarMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 2.0, 6)), craneDarkMat);
    radarMast.position.set(0, 5.5, -2.5);
    const gangway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.14, 2.4)), craneSteelMat);
    gangway.position.set(-2.9, 1.15, 0);
    gangway.rotation.z = 0.24;

    ferryShip.add(hull, bow, hullStripe, mainCabin, cabinWin, upperDeck, bridgeWin, funnel, radarMast, gangway);
    group.add(ferryShip);
    sailboats.push({ group: ferryShip, baseY: WATER_SURFACE_Y + 0.1, phase: 0.4 });
  }

  // Coastal Promenade Deck (split around East Grand Bridge z = -7..7)
  const promDeckSouth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.8, 0.85, 88.5)),
    sidewalkMat,
  );
  promDeckSouth.position.set(92.2, layout.sidewalkHeight - 0.425, 51.75);
  promDeckSouth.receiveShadow = enableShadows;
  const promDeckNorth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.8, 0.85, 6.5)),
    sidewalkMat,
  );
  promDeckNorth.position.set(92.2, layout.sidewalkHeight - 0.425, -10.75);
  promDeckNorth.receiveShadow = enableShadows;
  group.add(promDeckSouth, promDeckNorth);

  // Golden Sandy Beach sloping into the ocean (x = 95..114, z = 7.5..94)
  const sandGeo = trackGeo(new THREE.BoxGeometry(20, 0.6, 86.5));
  const sandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8d09e, roughness: 0.94, metalness: 0.0 }),
  );
  const beachMesh = new THREE.Mesh(sandGeo, sandMat);
  beachMesh.position.set(104.5, -0.35, 50.75);
  beachMesh.rotation.z = -0.032; // slopes gently from 0.06 at x=95 down into bay water
  beachMesh.receiveShadow = enableShadows;
  group.add(beachMesh);

  // Beach Umbrellas & Loungers along the Coastal Beach
  const umbrellaColors = [0xd94b3d, 0x2687a3, 0xe8a832, 0x3b8f64];
  for (let i = 0; i < 5; i++) {
    const uz = 8 + i * 18;
    if (Math.abs(uz - 42) < 6) continue;
    const ux = 100.5;
    const uy = -0.05;
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.5 })),
    );
    pole.position.set(ux, uy + 1.1, uz);
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.45, 0.55, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: umbrellaColors[i % umbrellaColors.length], roughness: 0.72 })),
    );
    canopy.position.set(ux, uy + 2.15, uz);
    canopy.castShadow = enableShadows;
    group.add(pole, canopy);
  }

  // Wooden Coastal Tourist Pier (x = 95..118.5, z = 39..45) + Water Ramp + Emerald Marina Dock + Coral Reef World
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a6142, roughness: 0.84 }));
  const pierDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 0.28, 6.2)), woodMat);
  pierDeck.position.set(106.8, layout.sidewalkHeight - 0.1, 42);
  pierDeck.receiveShadow = enableShadows;
  pierDeck.castShadow = enableShadows;
  group.add(pierDeck);

  // Sloped underwater continental sand shelves off Liberty Beach & Emerald Bay Marina
  const shelfGeo1 = trackGeo(new THREE.BoxGeometry(31, 0.8, 102));
  const shelf1 = new THREE.Mesh(shelfGeo1, seabedSandMat);
  shelf1.position.set(121.5, -7.2, 44);
  shelf1.rotation.z = -0.43;
  shelf1.receiveShadow = enableShadows;
  const shelfGeo2 = trackGeo(new THREE.BoxGeometry(29, 0.8, 30));
  const shelf2 = new THREE.Mesh(shelfGeo2, seabedSandMat);
  shelf2.position.set(219.5, -7.2, 33);
  shelf2.rotation.z = 0.44;
  shelf2.receiveShadow = enableShadows;
  group.add(shelf1, shelf2);

  // Boat launch ramp off end of Liberty Pier & Emerald Bay Marina Berth (x = 225.5..233.5, z = 28..36)
  const pierRamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.18, 4.0)), woodMat);
  pierRamp.position.set(119.8, -0.22, 42);
  pierRamp.rotation.z = -0.18;
  const emeraldDock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.28, 7.6)), woodMat);
  emeraldDock.position.set(229.5, 0.04, 32);
  emeraldDock.receiveShadow = enableShadows;
  group.add(pierRamp, emeraldDock);
  const emPileGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 14.2, 8));
  for (const ex of [226.2, 232.8]) {
    for (const ez of [28.6, 35.4]) {
      const ep = new THREE.Mesh(emPileGeo, craneDarkMat);
      ep.position.set(ex, -6.9, ez);
      const eCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 8)), craneBeaconMat);
      eCap.position.set(ex, 0.35, ez);
      group.add(ep, eCap);
    }
  }
  const emCanopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 0.18, 4.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45 })),
  );
  emCanopy.position.set(231.2, 2.95, 32);
  const emPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8));
  for (const ez of [30.2, 33.8]) {
    const p1 = new THREE.Mesh(emPostGeo, craneDarkMat);
    p1.position.set(232.6, 1.5, ez);
    const p2 = new THREE.Mesh(emPostGeo, craneDarkMat);
    p2.position.set(229.8, 1.5, ez);
    group.add(p1, p2);
  }
  group.add(emCanopy);

  // Pier support pilings (extending down to seabed)
  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 14.2, 8));
  for (let px = 97; px <= 117; px += 4.8) {
    for (const pz of [39.3, 44.7]) {
      const pile = new THREE.Mesh(pilingGeo, woodMat);
      pile.position.set(px, -7.0, pz);
      group.add(pile);
    }
  }

  // Gazebo at end of Tourist Pier (x = 115.5, z = 42)
  const gazPostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 8));
  for (const gx of [113.8, 117.2]) {
    for (const gz of [40.2, 43.8]) {
      const post = new THREE.Mesh(gazPostGeo, woodMat);
      post.position.set(gx, layout.sidewalkHeight + 1.3, gz);
      group.add(post);
    }
  }
  const gazRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(3.2, 1.35, 6)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2c7885, roughness: 0.68 })),
  );
  gazRoof.position.set(115.5, layout.sidewalkHeight + 3.25, 42);
  gazRoof.castShadow = enableShadows;
  group.add(gazRoof);

  // 4B. 3D Underwater Coral Reefs, Kelp Forest, Rock Arches, Sunken Shipwreck & Marine Wildlife
  const coralMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.72, emissive: 0x4c0519, emissiveIntensity: 0.16 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.74, emissive: 0x431407, emissiveIntensity: 0.14 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.7, emissive: 0x3b0764, emissiveIntensity: 0.18 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.68, emissive: 0x042f2e, emissiveIntensity: 0.16 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7, emissive: 0x422006, emissiveIntensity: 0.14 })),
  ];
  const reefRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.94 }));
  const kelpMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, side: THREE.DoubleSide }));
  const bubbleMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 }),
  );

  const reefRockGeo = trackGeo(new THREE.DodecahedronGeometry(1.8, 0));
  const brainCoralGeo = trackGeo(new THREE.SphereGeometry(0.95, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6));
  const stagBranchGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.24, 1.9, 6));
  const kelpGeo = trackGeo(new THREE.BoxGeometry(0.32, 4.8, 0.08));
  kelpGeo.translate(0, 2.4, 0);
  const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.14, 6, 6));

  const reefSpots: Array<[number, number, number]> = [
    [138, 22, 1.2], [146, 36, 1.5], [142, 54, 1.1], [154, 68, 1.4],
    [160, 32, 1.6], [172, 44, 1.3], [178, 66, 1.5], [186, 38, 1.4],
    [194, 52, 1.2], [202, 26, 1.5], [152, -24, 1.3], [176, -24, 1.4],
    [195, -62, 1.6], [144, -72, 1.2], [190, 74, 1.3], [134, 78, 1.1],
    [-26, -155, 1.4], [38, -148, 1.5], [-24, 145, 1.4], [46, 162, 1.5],
  ];
  reefSpots.forEach(([rx, rz, sc], idx) => {
    const cg = new THREE.Group();
    cg.position.set(rx, OCEAN_SEABED_Y - 0.15, rz);

    const boulder = new THREE.Mesh(reefRockGeo, reefRockMat);
    boulder.scale.set(sc * 1.3, sc * 0.7, sc * 1.1);
    boulder.rotation.y = idx * 0.85;
    cg.add(boulder);

    const cMat = coralMats[idx % coralMats.length];
    const brain = new THREE.Mesh(brainCoralGeo, cMat);
    brain.position.set(sc * 0.75, 0.2, sc * 0.4);
    brain.scale.setScalar(sc * 0.75);
    cg.add(brain);

    for (let b = 0; b < 3; b++) {
      const stag = new THREE.Mesh(stagBranchGeo, coralMats[(idx + b + 1) % coralMats.length]);
      stag.position.set((b - 1) * 0.55 * sc, 0.9, -0.45 * sc);
      stag.rotation.z = (b - 1) * 0.34;
      stag.rotation.x = (b % 2 === 0 ? 1 : -1) * 0.22;
      cg.add(stag);
    }

    // Swaying Kelp stalks around reef
    for (let k = 0; k < 2; k++) {
      const kelp = new THREE.Mesh(kelpGeo, kelpMat);
      kelp.position.set((k === 0 ? -1.4 : 1.5) * sc, 0, (k === 0 ? 0.9 : -1.1) * sc);
      kelp.scale.y = 0.8 + (idx % 3) * 0.38;
      cg.add(kelp);
      underwaterKelp.push({ mesh: kelp, phase: idx * 0.7 + k * 1.9, speed: 1.4 + (k % 2) * 0.35 });
    }

    // Rising Bubble plume on every 2nd coral vent
    if (idx % 2 === 0) {
      for (let b = 0; b < 3; b++) {
        const bub = new THREE.Mesh(bubbleGeo, bubbleMat);
        bub.position.set(rx + (b - 1) * 0.45, OCEAN_SEABED_Y + 1 + b * 3.2, rz + 0.3);
        group.add(bub);
        underwaterBubbles.push({
          mesh: bub,
          baseY: OCEAN_SEABED_Y + 0.5,
          phase: idx * 0.9 + b * 2.1,
          speed: 1.4 + (b % 2) * 0.4,
        });
      }
    }

    group.add(cg);
  });

  // Underwater Reef Stone Arches (swim-through / sub-through landmarks)
  for (const [ax, az, rot] of [[158, 42, 0.35], [182, 22, -0.45]] as const) {
    const arch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.8, 1.15, 8, 16, Math.PI)),
      reefRockMat,
    );
    arch.position.set(ax, OCEAN_SEABED_Y - 0.3, az);
    arch.rotation.y = rot;
    group.add(arch);
  }

  // Sunken Wooden Galleon Shipwreck & Glowing Treasure Chest at (165, -13.5, 58)
  const wreckGroup = new THREE.Group();
  wreckGroup.position.set(165, OCEAN_SEABED_Y + 0.3, 58);
  wreckGroup.rotation.set(0.08, -0.52, -0.18);
  const wreckWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 }));
  const wreckHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 2.8, 14.5)), wreckWoodMat);
  wreckHull.position.y = 1.2;
  const wreckBow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.4, 4.2, 6)), wreckWoodMat);
  wreckBow.rotation.x = -Math.PI * 0.5;
  wreckBow.position.set(0, 1.4, -9.2);
  const wreckMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 8.8, 8)), wreckWoodMat);
  wreckMast.position.set(0, 5.2, -1.2);
  wreckMast.rotation.z = 0.28;
  const wreckYard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 5.2, 6)), wreckWoodMat);
  wreckYard.rotation.z = Math.PI * 0.5;
  wreckYard.position.set(0.6, 6.8, -1.2);
  const chestBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.95, 0.95)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.35 })),
  );
  chestBox.position.set(1.6, 2.75, 2.5);
  const chestGold = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 0.25, 0.72)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.22, metalness: 0.85 })),
  );
  chestGold.position.set(1.6, 3.26, 2.5);
  wreckGroup.add(wreckHull, wreckBow, wreckMast, wreckYard, chestBox, chestGold);
  group.add(wreckGroup);

  // Animated Underwater Tropical Fish Schools & Graceful Manta Rays
  const fishBodyGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 6));
  fishBodyGeo.scale(0.65, 0.85, 1.6);
  const fishTailGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.32, 4));
  fishTailGeo.rotateX(Math.PI * 0.5);
  const fishColors = [0xf59e0b, 0x38bdf8, 0xf43f5e, 0xfacc15, 0x2dd4bf];
  const fishMats = fishColors.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.15 })),
  );

  for (const [sx, sy, sz, rad, speed, count] of [
    [146, -5.2, 36, 9.5, 0.42, 8],
    [166, -7.8, 56, 11.5, -0.34, 10],
    [192, -6.0, 32, 10.0, 0.38, 8],
    [168, -5.6, -34, 12.0, 0.32, 7],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(sx, sy, sz);
    const fins: THREE.Mesh[] = [];
    for (let f = 0; f < count; f++) {
      const ang = (f / count) * Math.PI * 2;
      const fg = new THREE.Group();
      const rOff = rad + ((f % 3) - 1) * 1.4;
      fg.position.set(Math.cos(ang) * rOff, ((f % 3) - 1) * 0.85, Math.sin(ang) * rOff);
      fg.rotation.y = speed > 0 ? -ang : -ang + Math.PI;
      const fm = fishMats[f % fishMats.length];
      const fBody = new THREE.Mesh(fishBodyGeo, fm);
      const fTail = new THREE.Mesh(fishTailGeo, fm);
      fTail.position.set(0, 0, 0.36);
      fg.add(fBody, fTail);
      pivot.add(fg);
      fins.push(fTail);
    }
    group.add(pivot);
    underwaterFishSchools.push({ pivot, speed, phase: sx * 0.1, fishFins: fins });
  }

  const mantaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.42, metalness: 0.18 }));
  const mantaBodyGeo = trackGeo(new THREE.SphereGeometry(0.75, 10, 8));
  mantaBodyGeo.scale(1.1, 0.24, 1.6);
  const mantaWingGeo = trackGeo(new THREE.ConeGeometry(1.45, 2.2, 3));
  mantaWingGeo.rotateZ(Math.PI * 0.5);
  mantaWingGeo.scale(1.0, 0.12, 0.85);
  for (const [mx, mz, rx, rz, my, sp] of [
    [164, 40, 22, 18, -4.6, 0.22],
    [186, -24, 24, 18, -6.4, -0.19],
  ] as const) {
    const mg = new THREE.Group();
    const mBody = new THREE.Mesh(mantaBodyGeo, mantaMat);
    const wingL = new THREE.Mesh(mantaWingGeo, mantaMat);
    wingL.position.set(-1.1, 0, 0.1);
    const wingR = new THREE.Mesh(mantaWingGeo, mantaMat);
    wingR.rotation.y = Math.PI;
    wingR.position.set(1.1, 0, 0.1);
    const mTail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.08, 2.1, 6)), mantaMat);
    mTail.rotation.x = Math.PI * 0.5;
    mTail.position.set(0, 0, 1.8);
    mg.add(mBody, wingL, wingR, mTail);
    group.add(mg);
    underwaterMantas.push({
      group: mg,
      centerX: mx,
      centerZ: mz,
      radiusX: rx,
      radiusZ: rz,
      baseY: my,
      speed: sp,
      phase: mx * 0.05,
      wingL,
      wingR,
    });
  }

  // 5. Shared Emissive Window & Lamp Materials (updated dynamically by TimeOfDay)
  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafa,
      map: textures.commercialFacadeMap,
      emissive: 0xffd791,
      emissiveMap: textures.commercialFacadeMap,
      emissiveIntensity: 0.15,
      roughness: 0.18,
      metalness: 0.38,
    }),
  );

  const glassLobbyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x264b68, roughness: 0.12, metalness: 0.74 }),
  );
  const modernCurtainGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa5d8ff,
      map: textures.buildingWindowMap,
      emissive: 0x38bdf8,
      emissiveMap: textures.buildingWindowMap,
      emissiveIntensity: 0.14,
      roughness: 0.1,
      metalness: 0.72,
    }),
  );
  buildingWindowMats.push(modernCurtainGlassMat);
  const sleekAluminumMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.74 }),
  );
  const bronzeFinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.28, metalness: 0.65 }),
  );
  const modernSolarPanelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f2547, roughness: 0.18, metalness: 0.72 }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x29323d, roughness: 0.32, metalness: 0.76 }),
  );
  const roofHvacMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.78, metalness: 0.2 }),
  );

  const enterableBuildingIds = new Set(layout.entrances.map((e) => e.buildingId));

  // 6. Composite 3D Modern Buildings (Skyscrapers, Offices, Mall, Store, Apartments, Clean-Tech Warehouses, Restaurants)
  const buildUrbanBuilding = (b: BuildingSpec) => {
    const isIslandLandmark =
      b.style === 'megatall_petronas' ||
      b.style === 'megatall_taipei101' ||
      b.style === 'temple_borobudur';
    const bGroup = new THREE.Group();
    const groundOffsetY = b.style === 'zoo_oceanarium' ? 0.2 : isIslandLandmark ? 0.28 : layout.sidewalkHeight;
    bGroup.position.set(b.x, groundOffsetY, b.z);

    if (b.style === 'store') {
      const wallMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.42, metalness: 0.18 }),
      );
      const storeAccentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: b.accentColor,
          emissive: b.accentColor,
          emissiveIntensity: 0.22,
          roughness: 0.3,
          metalness: 0.55,
        }),
      );
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)),
        wallMat,
      );
      body.position.y = b.height * 0.5;
      body.castShadow = enableShadows;
      body.receiveShadow = enableShadows;
      bGroup.add(body);

      const signBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.34, 0.72, b.depth + 0.34)),
        storeAccentMat,
      );
      signBand.position.y = b.height - 0.48;
      bGroup.add(signBand);

      const parapet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.42, 0.24, b.depth + 0.42)),
        sleekAluminumMat,
      );
      parapet.position.y = b.height + 0.12;
      bGroup.add(parapet);

      // Modern wraparound showcase glass vitrine + vertical aluminum blades
      const storeWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 2.2, 2.4)),
        modernCurtainGlassMat,
      );
      storeWin.position.set(-b.width * 0.5 - 0.04, 1.5, -2.25);
      const storeWin2 = storeWin.clone();
      storeWin2.position.z = 2.25;
      const sideWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.62, 2.0, 0.14)),
        modernCurtainGlassMat,
      );
      sideWin.position.set(0, 1.5, b.depth * 0.5 + 0.04);
      const bladeFin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.55, b.height + 0.7, 0.18)),
        sleekAluminumMat,
      );
      bladeFin.position.set(-b.width * 0.5 - 0.15, (b.height + 0.7) * 0.5, -b.depth * 0.42);
      bGroup.add(storeWin, storeWin2, sideWin, bladeFin);

      // Cantilevered flat architectural glass-and-aluminum canopy + rooftop solar panels
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.85, 0.16, b.depth * 0.84)),
        sleekAluminumMat,
      );
      canopy.position.set(-b.width * 0.5 - 0.85, 3.2, 0);
      const solar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.55, 0.12, b.depth * 0.5)),
        modernSolarPanelMat,
      );
      solar.position.set(0, b.height + 0.35, 0);
      solar.rotation.z = -0.14;
      bGroup.add(canopy, solar);

      group.add(bGroup);
      return;
    }

    if (b.style === 'airport_terminal') {
      // Sculpted Gull-Wing Curved Airport Terminal + Slanted Glass Concourse + V-Columns + Passenger Jetway + Airport Code Gantry
      const wallMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.42, metalness: 0.2 }),
      );
      const wingMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.48 }),
      );
      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: b.accentColor,
          emissive: b.accentColor,
          emissiveIntensity: 0.18,
          roughness: 0.32,
          metalness: 0.55,
        }),
      );
      const concourseGlassMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          map: textures.buildingWindowMap,
          emissive: 0x38bdf8,
          emissiveMap: textures.buildingWindowMap,
          emissiveIntensity: 0.18,
          roughness: 0.12,
          metalness: 0.62,
        }),
      );
      buildingWindowMats.push(concourseGlassMat);

      const core = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.88, b.height * 0.72, b.depth * 0.82)),
        wallMat,
      );
      core.position.y = b.height * 0.36;
      core.castShadow = enableShadows;
      core.receiveShadow = enableShadows;
      bGroup.add(core);

      const glassConcourse = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.96, b.height * 0.58, b.depth * 0.96)),
        concourseGlassMat,
      );
      glassConcourse.position.y = b.height * 0.34;
      bGroup.add(glassConcourse);

      // Architectural Curtain-Wall Mullions & Horizontal Sunshade Fins along South & North Facades
      const mullionGeo = trackGeo(new THREE.BoxGeometry(0.18, b.height * 0.64, 0.22));
      for (let mx = -b.width * 0.44; mx <= b.width * 0.44; mx += 3.6) {
        const mS = new THREE.Mesh(mullionGeo, darkMetalMat);
        mS.position.set(mx, b.height * 0.34, b.depth * 0.48 + 0.06);
        const mN = new THREE.Mesh(mullionGeo, darkMetalMat);
        mN.position.set(mx, b.height * 0.34, -b.depth * 0.48 - 0.06);
        bGroup.add(mS, mN);
      }

      // Sweeping Gull-Wing Airfoil Canopy Roof extruded along Z + Structural Exposed Steel Roof Ribs
      const hw = b.width * 0.5 + 2.4;
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-hw, 1.35);
      roofShape.quadraticCurveTo(-hw * 0.45, -0.35, 0, 0.85);
      roofShape.quadraticCurveTo(hw * 0.45, -0.35, hw, 1.35);
      roofShape.lineTo(hw, 1.95);
      roofShape.quadraticCurveTo(hw * 0.45, 0.25, 0, 1.55);
      roofShape.quadraticCurveTo(-hw * 0.45, 0.25, -hw, 1.95);
      roofShape.closePath();

      const gullGeo = trackGeo(
        new THREE.ExtrudeGeometry(roofShape, {
          depth: b.depth + 3.8,
          bevelEnabled: true,
          bevelThickness: 0.14,
          bevelSize: 0.14,
          bevelSegments: 2,
          curveSegments: 16,
        }),
      );
      gullGeo.translate(0, 0, -(b.depth + 3.8) * 0.5);
      const gullRoof = new THREE.Mesh(gullGeo, wingMat);
      gullRoof.position.y = b.height * 0.68;
      gullRoof.castShadow = enableShadows;
      bGroup.add(gullRoof);

      const roofRibGeo = trackGeo(new THREE.BoxGeometry(b.width + 4.4, 0.22, 0.32));
      for (const rz of [-b.depth * 0.36, 0, b.depth * 0.36]) {
        const rib = new THREE.Mesh(roofRibGeo, darkMetalMat);
        rib.position.set(0, b.height * 0.69, rz);
        bGroup.add(rib);
      }

      // Curbside Arrival & Departure Drop-off Portico Canopy (North/City Side)
      const curbCanopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.62, 0.22, 3.2)),
        wingMat,
      );
      curbCanopy.position.set(0, 3.6, -b.depth * 0.5 - 1.55);
      const curbTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.62, 0.12, 0.18)),
        accentMat,
      );
      curbTrim.position.set(0, 3.55, -b.depth * 0.5 - 3.12);
      bGroup.add(curbCanopy, curbTrim);

      // Sculpted V-Columns along South Entrance Concourse
      const vColGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.18, b.height * 0.78, 8));
      for (const vx of [-b.width * 0.36, -b.width * 0.14, b.width * 0.14, b.width * 0.36]) {
        const colL = new THREE.Mesh(vColGeo, accentMat);
        colL.position.set(vx - 0.5, b.height * 0.38, b.depth * 0.5 + 1.2);
        colL.rotation.z = -0.18;
        const colR = new THREE.Mesh(vColGeo, accentMat);
        colR.position.set(vx + 0.5, b.height * 0.38, b.depth * 0.5 + 1.2);
        colR.rotation.z = 0.18;
        bGroup.add(colL, colR);
      }

      // Articulated Accordion Glass Passenger Jetway (Garbarata) extending toward apron gate
      const jx = b.width * 0.26;
      const rotunda = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.55, 2.4, 12)), darkMetalMat);
      rotunda.position.set(jx, 3.35, b.depth * 0.5 + 0.8);
      const jetwayTube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 2.15, 7.6)), wingMat);
      jetwayTube.position.set(jx, 3.35, b.depth * 0.5 + 4.4);
      jetwayTube.castShadow = enableShadows;
      for (let jz = 2.0; jz <= 7.2; jz += 1.3) {
        const ring = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 2.28, 0.18)), darkMetalMat);
        ring.position.set(jx, 3.35, b.depth * 0.5 + jz);
        bGroup.add(ring);
      }
      const cabHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 2.3, 1.2)), darkMetalMat);
      cabHead.position.set(jx, 3.3, b.depth * 0.5 + 8.4);
      const jetwayCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 2.75, 8)), darkMetalMat);
      jetwayCol.position.set(jx, 1.65, b.depth * 0.5 + 7.2);
      const bogieBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.35, 0.6)), darkMetalMat);
      bogieBeam.position.set(jx, 0.32, b.depth * 0.5 + 7.2);
      const bogieWheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10));
      for (const wx of [-0.65, 0.65]) {
        const wheel = new THREE.Mesh(bogieWheelGeo, darkMetalMat);
        wheel.rotation.z = Math.PI * 0.5;
        wheel.position.set(jx + wx, 0.28, b.depth * 0.5 + 7.2);
        bGroup.add(wheel);
      }
      bGroup.add(rotunda, jetwayTube, cabHead, jetwayCol, bogieBeam);

      // Airport Terminal Code Gantry Sign
      const apCode =
        b.id.includes('emerald')
          ? 'EMB · EMERALD BAY'
          : b.id.includes('highland')
            ? 'HLD · HIGHLAND AERO'
            : b.id.includes('golden')
              ? 'GZH · GOLDEN HORIZON'
              : b.id.includes('jayakarta')
                ? 'JKT · KOTA JAYAKARTA'
                : b.id.includes('mataram')
                  ? 'MTR · KOTA MATARAM'
                  : b.id.includes('dewata')
                    ? 'DWT · KOTA DEWATA'
                    : b.id.includes('minang')
                      ? 'MNG · KOTA MINANG'
                      : 'LBY · LIBERTY INTL';
      const apCanvas = document.createElement('canvas');
      apCanvas.width = 512;
      apCanvas.height = 128;
      const aCtx = apCanvas.getContext('2d');
      if (aCtx) {
        aCtx.fillStyle = '#0f172a';
        aCtx.fillRect(0, 0, 512, 128);
        aCtx.strokeStyle = '#38bdf8';
        aCtx.lineWidth = 6;
        aCtx.strokeRect(6, 6, 500, 116);
        aCtx.fillStyle = '#f8fafc';
        aCtx.font = 'bold 38px Inter, system-ui, sans-serif';
        aCtx.textAlign = 'center';
        aCtx.textBaseline = 'middle';
        aCtx.fillText(apCode, 256, 48);
        aCtx.fillStyle = '#38bdf8';
        aCtx.font = 'bold 20px Inter, system-ui, sans-serif';
        aCtx.fillText('SKYLINE AIR DEPARTURES', 256, 92);
      }
      const apTex = trackTex(new THREE.CanvasTexture(apCanvas));
      apTex.colorSpace = THREE.SRGBColorSpace;
      const apSignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: apTex,
          emissive: 0xe0f2fe,
          emissiveMap: apTex,
          emissiveIntensity: 0.72,
          roughness: 0.3,
        }),
      );
      const apSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 1.55, 0.28)), apSignMat);
      apSign.position.set(0, 4.1, b.depth * 0.5 + 1.55);
      bGroup.add(apSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'reward_center') {
      // Sculpted Flagship CITY REWARD CENTER showroom: V-pillars, angled gold halo, glowing vitrine & rotating diamond emblem
      const baseMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.42, metalness: 0.25 }),
      );
      const goldMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: b.accentColor,
          emissive: 0xd97706,
          emissiveIntensity: 0.28,
          roughness: 0.24,
          metalness: 0.62,
        }),
      );
      const cyanGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.38,
          roughness: 0.14,
          metalness: 0.45,
        }),
      );
      buildingWindowMats.push(cyanGlowMat);

      const lowerBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width, b.height * 0.62, b.depth)),
        baseMat,
      );
      lowerBody.position.y = b.height * 0.31;
      lowerBody.castShadow = enableShadows;
      lowerBody.receiveShadow = enableShadows;
      bGroup.add(lowerBody);

      const goldBelt = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.55, 0.52, b.depth + 0.55)),
        goldMat,
      );
      goldBelt.position.y = b.height * 0.62;
      bGroup.add(goldBelt);

      const upperShowroom = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(b.width * 0.44, b.width * 0.48, b.height * 0.38, 12)),
        cyanGlowMat,
      );
      upperShowroom.position.y = b.height * 0.81;
      upperShowroom.castShadow = enableShadows;
      bGroup.add(upperShowroom);

      const haloCrown = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(b.width * 0.48, 0.24, 10, 28)),
        goldMat,
      );
      haloCrown.rotation.x = Math.PI * 0.5;
      haloCrown.rotation.y = 0.12;
      haloCrown.position.y = b.height + 0.35;
      bGroup.add(haloCrown);

      // Rotating Floating Golden Diamond Emblem above Reward Center
      const crystal = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(1.15, 0)),
        goldMat,
      );
      crystal.position.set(0, b.height + 2.15, 0);
      crystal.scale.set(1, 1.35, 1);
      bGroup.add(crystal);
      landmarkSpinners.push({ obj: crystal, speed: 1.35, bobBaseY: b.height + 2.15, bobAmp: 0.24 });

      // West-facing showcase windows + V-columns + canopy
      const vitrineW = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 2.25, 2.2)),
        windowGlowMat,
      );
      vitrineW.position.set(-b.width * 0.5 - 0.04, 1.55, -2.55);
      const vitrineW2 = vitrineW.clone();
      vitrineW2.position.z = 2.55;
      bGroup.add(vitrineW, vitrineW2);

      const vColGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.1, 8));
      for (const vz of [-3.4, 3.4]) {
        const p1 = new THREE.Mesh(vColGeo, goldMat);
        p1.position.set(-b.width * 0.5 - 1.35, 1.55, vz);
        p1.rotation.x = vz < 0 ? 0.18 : -0.18;
        bGroup.add(p1);
      }

      const awning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.9, 0.24, b.depth * 0.76)),
        goldMat,
      );
      awning.position.set(-b.width * 0.5 - 0.9, 3.18, 0);
      awning.rotation.z = -0.18;
      bGroup.add(awning);

      const rcCanvas = document.createElement('canvas');
      rcCanvas.width = 512;
      rcCanvas.height = 128;
      const rCtx = rcCanvas.getContext('2d');
      if (rCtx) {
        rCtx.fillStyle = '#0f172a';
        rCtx.fillRect(0, 0, 512, 128);
        rCtx.strokeStyle = '#fbbf24';
        rCtx.lineWidth = 8;
        rCtx.strokeRect(6, 6, 500, 116);
        rCtx.fillStyle = '#fbbf24';
        rCtx.font = 'bold 34px Inter, system-ui, sans-serif';
        rCtx.textAlign = 'center';
        rCtx.textBaseline = 'middle';
        rCtx.fillText('CITY REWARD CENTER', 256, 48);
        rCtx.fillStyle = '#38bdf8';
        rCtx.font = 'bold 22px Inter, system-ui, sans-serif';
        rCtx.fillText('KP SHOP & CHARACTER STUDIO', 256, 90);
      }
      const rcTex = trackTex(new THREE.CanvasTexture(rcCanvas));
      rcTex.colorSpace = THREE.SRGBColorSpace;
      const rcSignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: rcTex,
          emissive: 0xfef3c7,
          emissiveMap: rcTex,
          emissiveIntensity: 0.78,
          roughness: 0.3,
        }),
      );
      const westSign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 1.35, 5.4)),
        rcSignMat,
      );
      westSign.position.set(-b.width * 0.5 - 0.22, 4.35, 0);
      bGroup.add(westSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'factory' || b.style === 'warehouse' || b.style === 'workshop') {
      // Modern Clean-Tech Logistics & Eco-Industry Hub with clerestory ribbon windows & rooftop solar arrays
      const wallMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.48, metalness: 0.34 }),
      );
      const trimMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.34, metalness: 0.52 }),
      );
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)),
        wallMat,
      );
      body.position.y = b.height * 0.5;
      body.castShadow = enableShadows;
      body.receiveShadow = enableShadows;
      bGroup.add(body);

      const clerestoryGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.14, 0.9, b.depth + 0.14)),
        modernCurtainGlassMat,
      );
      clerestoryGlass.position.y = b.height - 1.25;
      bGroup.add(clerestoryGlass);

      const trimBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.36, 0.45, b.depth + 0.36)),
        trimMat,
      );
      trimBand.position.y = b.height - 0.35;
      bGroup.add(trimBand);

      // Vertical architectural ribs & cantilevered loading canopy
      const ribGeo = trackGeo(new THREE.BoxGeometry(0.24, b.height, 0.26));
      for (const rx of [-b.width * 0.34, 0, b.width * 0.34]) {
        const rf = new THREE.Mesh(ribGeo, sleekAluminumMat);
        rf.position.set(rx, b.height * 0.5, b.depth * 0.5 + 0.06);
        const rb = new THREE.Mesh(ribGeo, sleekAluminumMat);
        rb.position.set(rx, b.height * 0.5, -b.depth * 0.5 - 0.06);
        bGroup.add(rf, rb);
      }
      const bayCanopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.6, 0.16, 1.9)),
        sleekAluminumMat,
      );
      bayCanopy.position.set(0, 3.6, b.depth * 0.5 + 0.9);
      bGroup.add(bayCanopy);

      // Rooftop clean-energy photovoltaic solar rows
      const solarGeo = trackGeo(new THREE.BoxGeometry(b.width * 0.72, 0.1, 1.9));
      for (const sz of [-b.depth * 0.22, 0, b.depth * 0.22]) {
        const panel = new THREE.Mesh(solarGeo, modernSolarPanelMat);
        panel.position.set(0, b.height + 0.32, sz);
        panel.rotation.x = 0.24;
        bGroup.add(panel);
      }

      if (b.style === 'factory') {
        const stackGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.78, 7.2, 12));
        for (const sx of [-b.width * 0.3, b.width * 0.3]) {
          const stack = new THREE.Mesh(stackGeo, sleekAluminumMat);
          stack.position.set(sx, b.height + 3.4, -b.depth * 0.28);
          stack.castShadow = enableShadows;
          bGroup.add(stack);
        }
      }
      group.add(bGroup);
      return;
    }

    if (b.style === 'mall') {
      // Sleek Modern Shopping Mall: glass curtain-wall podium, anodized brise-soleil louvers, barrel-vault atrium skylight
      const wallMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: b.primaryColor,
          map: textures.commercialFacadeMap,
          roughness: 0.32,
          metalness: 0.34,
        }),
      );
      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.26, metalness: 0.62 }),
      );
      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width, b.height * 0.66, b.depth)),
        wallMat,
      );
      base.position.y = b.height * 0.33;
      base.castShadow = enableShadows;
      base.receiveShadow = enableShadows;
      bGroup.add(base);

      // Sleek glass curtain frieze + horizontal brise-soleil sun fins
      const glassFrieze = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.16, b.height * 0.24, b.depth + 0.16)),
        modernCurtainGlassMat,
      );
      glassFrieze.position.y = b.height * 0.5;
      bGroup.add(glassFrieze);

      const louverBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.65, 0.26, b.depth + 0.65)),
        sleekAluminumMat,
      );
      louverBand.position.y = b.height * 0.64;
      bGroup.add(louverBand);

      const pilGeo = trackGeo(new THREE.BoxGeometry(0.45, b.height * 0.72, 0.45));
      for (const px of [-b.width * 0.48, -b.width * 0.22, b.width * 0.22, b.width * 0.48]) {
        for (const pz of [-b.depth * 0.49, b.depth * 0.49]) {
          const pil = new THREE.Mesh(pilGeo, sleekAluminumMat);
          pil.position.set(px, b.height * 0.36, pz);
          bGroup.add(pil);
        }
      }

      const atriumMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xbde4ff,
          map: textures.buildingWindowMap,
          emissive: 0x38bdf8,
          emissiveMap: textures.buildingWindowMap,
          emissiveIntensity: 0.16,
          roughness: 0.1,
          metalness: 0.68,
        }),
      );
      buildingWindowMats.push(atriumMat);

      const vaultRadius = b.depth * 0.44;
      const barrelVault = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(vaultRadius, vaultRadius, b.width * 0.9, 18, 1, false, 0, Math.PI)),
        atriumMat,
      );
      barrelVault.rotation.z = Math.PI * 0.5;
      barrelVault.scale.set(0.68, 1, 1);
      barrelVault.position.y = b.height * 0.66;
      barrelVault.castShadow = enableShadows;
      bGroup.add(barrelVault);

      const archRibGeo = trackGeo(new THREE.TorusGeometry(vaultRadius + 0.14, 0.16, 6, 18, Math.PI));
      for (const rx of [-b.width * 0.38, 0, b.width * 0.38]) {
        const rib = new THREE.Mesh(archRibGeo, accentMat);
        rib.rotation.y = Math.PI * 0.5;
        rib.scale.set(1, 0.68, 1);
        rib.position.set(rx, b.height * 0.66, 0);
        bGroup.add(rib);
      }

      const porticoArch = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 3.0, 14, 1, false, 0, Math.PI)),
        sleekAluminumMat,
      );
      porticoArch.rotation.x = Math.PI * 0.5;
      porticoArch.scale.set(1.35, 1, 0.45);
      porticoArch.position.set(0, 3.3, b.depth * 0.5 + 1.3);
      bGroup.add(porticoArch);

      const portColGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 3.3, 8));
      for (const cx of [-3.0, 3.0]) {
        const pCol = new THREE.Mesh(portColGeo, accentMat);
        pCol.position.set(cx, 1.65, b.depth * 0.5 + 2.45);
        bGroup.add(pCol);
      }

      group.add(bGroup);
      return;
    }

    if (b.style === 'apartment') {
      // Contemporary Urban Condominium with floor-to-ceiling glazing, glass balcony balustrades & rooftop pergola + solar
      const wallMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: b.primaryColor,
          map: textures.commercialFacadeMap,
          emissive: 0xffd599,
          emissiveMap: textures.commercialFacadeMap,
          emissiveIntensity: 0.11,
          roughness: 0.36,
          metalness: 0.28,
        }),
      );
      buildingWindowMats.push(wallMat);

      const lobbyBandH = Math.min(3.3, b.height * 0.22);
      const lobbyBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.16, lobbyBandH, b.depth + 0.16)),
        modernCurtainGlassMat,
      );
      lobbyBand.position.y = lobbyBandH * 0.5;
      bGroup.add(lobbyBand);

      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)),
        wallMat,
      );
      body.position.y = b.height * 0.5;
      body.castShadow = enableShadows;
      body.receiveShadow = enableShadows;
      bGroup.add(body);

      const balcMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.22 }));
      const railMat = trackMat(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.28, metalness: 0.62 }));
      const pilGeo = trackGeo(new THREE.BoxGeometry(0.36, b.height + 0.3, 0.36));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pil = new THREE.Mesh(pilGeo, sleekAluminumMat);
          pil.position.set(sx * (b.width * 0.49), b.height * 0.5, sz * (b.depth * 0.49));
          bGroup.add(pil);
        }
      }

      for (let fy = 3.5; fy < b.height - 1.2; fy += 3.2) {
        const slab = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.width + 0.36, 0.18, b.depth + 0.36)),
          sleekAluminumMat,
        );
        slab.position.y = fy - 0.14;
        bGroup.add(slab);

        const balc = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width * 0.52, 0.2, 1.25)), balcMat);
        balc.position.set(0, fy, b.depth * 0.5 + 0.58);
        const rail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.width * 0.52, 0.85, 0.08)),
          modernCurtainGlassMat,
        );
        rail.position.set(0, fy + 0.5, b.depth * 0.5 + 1.16);
        const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width * 0.54, 0.08, 0.12)), railMat);
        topBar.position.set(0, fy + 0.94, b.depth * 0.5 + 1.16);
        bGroup.add(balc, rail, topBar);
      }

      const parapet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.42, 0.45, b.depth + 0.42)),
        sleekAluminumMat,
      );
      parapet.position.y = b.height + 0.22;
      bGroup.add(parapet);

      const pent = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.42, 1.75, b.depth * 0.38)),
        modernCurtainGlassMat,
      );
      pent.position.set(-b.width * 0.14, b.height + 1.1, -b.depth * 0.12);
      const solar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.36, 0.1, b.depth * 0.32)),
        modernSolarPanelMat,
      );
      solar.position.set(b.width * 0.22, b.height + 0.65, b.depth * 0.14);
      solar.rotation.x = 0.2;
      bGroup.add(pent, solar);

      group.add(bGroup);
      return;
    }

    if (b.style === 'megatall_burj') {
      // Sculpted Y-Wing Bundled-Tube Megatall Tower (Menara Burj Nusantara: 138m Skydeck + 172m Telescoping Spire)
      const skyGlassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          map: textures.buildingWindowMap,
          emissive: 0x38bdf8,
          emissiveMap: textures.buildingWindowMap,
          emissiveIntensity: 0.24,
          roughness: 0.14,
          metalness: 0.68,
          clearcoat: 0.92,
          clearcoatRoughness: 0.08,
        }),
      );
      buildingWindowMats.push(skyGlassMat as unknown as THREE.MeshStandardMaterial);

      const titaniumMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.86 }),
      );
      const champagneGoldMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfcd34d,
          emissive: 0xd97706,
          emissiveIntensity: 0.35,
          roughness: 0.22,
          metalness: 0.78,
        }),
      );
      const spineGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.4,
        }),
      );

      // 1. Grand Hexagonal Marble & Glass Arrival Podium (0 .. 8.5m)
      const podiumBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(9.4, 9.8, 2.2, 6)),
        titaniumMat,
      );
      podiumBase.position.y = 1.1;
      podiumBase.receiveShadow = enableShadows;
      bGroup.add(podiumBase);

      const lobbyRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(8.9, 9.2, 6.2, 6)),
        modernCurtainGlassMat,
      );
      lobbyRing.position.y = 4.6;
      lobbyRing.castShadow = enableShadows;
      bGroup.add(lobbyRing);

      // Grand Cantilevered South Entrance Porte-Cochere (z = +9.8m)
      const canopyDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.6, 0.32, 3.2)),
        titaniumMat,
      );
      canopyDeck.position.set(0, 4.15, b.depth * 0.5 + 0.95);
      const canopyGlow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.2, 0.14, 0.26)),
        champagneGoldMat,
      );
      canopyGlow.position.set(0, 4.15, b.depth * 0.5 + 2.52);
      const portColGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 4.15, 10));
      for (const px of [-3.6, 3.6]) {
        const col = new THREE.Mesh(portColGeo, champagneGoldMat);
        col.position.set(px, 2.08, b.depth * 0.5 + 1.9);
        bGroup.add(col);
      }
      bGroup.add(canopyDeck, canopyGlow);

      // 2. Central Hexagonal Core + 5 Graceful Setback Y-Wing Tiers (0 .. 138m)
      const coreHex = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(6.5, 7.6, b.height, 6)),
        skyGlassMat,
      );
      coreHex.position.y = b.height * 0.5;
      coreHex.castShadow = enableShadows;
      coreHex.receiveShadow = enableShadows;
      bGroup.add(coreHex);

      // 3 Radiating Y-Wings at 90deg (South plaza), 210deg (NW), 330deg (NE)
      const wingAngles = [Math.PI * 0.5, Math.PI * 0.5 + (Math.PI * 2) / 3, Math.PI * 0.5 + (Math.PI * 4) / 3];
      const tierDefs: Array<{ h: number; reach: number; width: number }> = [
        { h: 32, reach: 9.5, width: 5.4 },
        { h: 60, reach: 8.4, width: 4.6 },
        { h: 88, reach: 7.4, width: 3.9 },
        { h: 114, reach: 6.5, width: 3.3 },
        { h: 134, reach: 5.7, width: 2.7 },
      ];

      for (let wi = 0; wi < wingAngles.length; wi++) {
        const ang = wingAngles[wi];
        const dirX = Math.cos(ang);
        const dirZ = Math.sin(ang);
        for (let ti = 0; ti < tierDefs.length; ti++) {
          const td = tierDefs[ti];
          const wingLen = td.reach * 0.72;
          const wingMid = td.reach * 0.44;
          const wingMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(td.width, td.h, wingLen)),
            skyGlassMat,
          );
          wingMesh.position.set(dirX * wingMid, td.h * 0.5, dirZ * wingMid);
          wingMesh.rotation.y = -ang + Math.PI * 0.5;
          if (ti === 0) wingMesh.castShadow = enableShadows;
          bGroup.add(wingMesh);

          // Metallic titanium bullnose rib along wing outer edge
          const ribMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.44, 0.56, td.h + 0.4, 8)),
            titaniumMat,
          );
          ribMesh.position.set(dirX * td.reach * 0.82, td.h * 0.5, dirZ * td.reach * 0.82);
          bGroup.add(ribMesh);

          // Illuminated setback terrace ring collar
          const terraceCap = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(td.width + 0.36, 0.42, wingLen + 0.36)),
            ti % 2 === 0 ? champagneGoldMat : spineGlowMat,
          );
          terraceCap.position.set(dirX * wingMid, td.h + 0.21, dirZ * wingMid);
          terraceCap.rotation.y = -ang + Math.PI * 0.5;
          bGroup.add(terraceCap);
        }

        // Full-height illuminated vertical skyline spine fin on each Y-wing
        const spineFin = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, b.height - 6, 0.32)),
          spineGlowMat,
        );
        spineFin.position.set(dirX * 5.8, (b.height - 6) * 0.5 + 3, dirZ * 5.8);
        spineFin.rotation.y = -ang + Math.PI * 0.5;
        bGroup.add(spineFin);
      }

      // Horizontal brushed aluminum sky-belt ribs every 14m
      for (let by = 14; by < b.height - 4; by += 14) {
        const belt = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(7.05, 7.05, 0.38, 6)),
          titaniumMat,
        );
        belt.position.y = by;
        bGroup.add(belt);
      }

      // 3. Summit Skydeck Crown (13.0 x 13.0 flat pad at y = 138m supporting roof_burj_nusantara)
      const crownSlab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(13.2, 1.8, 13.2)),
        titaniumMat,
      );
      crownSlab.position.y = b.height - 0.9;
      crownSlab.receiveShadow = enableShadows;
      const crownHalo = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(13.6, 0.52, 13.6)),
        spineGlowMat,
      );
      crownHalo.position.y = b.height - 1.95;
      bGroup.add(crownSlab, crownHalo);

      // 4. Telescoping Spire Pinnacle reaching 188m (World's Tallest!) at NW crown shoulder (-4.8, -4.8) clear of helipad & stairhouse
      const spX = -4.8;
      const spZ = -4.8;
      const spirePodium = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.15, 1.65, 5.5, 8)),
        titaniumMat,
      );
      spirePodium.position.set(spX, b.height + 2.75, spZ);
      const spireLower = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.62, 1.05, 11.5, 8)),
        titaniumMat,
      );
      spireLower.position.set(spX, b.height + 10.5, spZ);
      const spireMid = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.58, 10.5, 8)),
        champagneGoldMat,
      );
      spireMid.position.set(spX, b.height + 20.5, spZ);
      const spireNeedle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.24, 11.5, 8)),
        titaniumMat,
      );
      spireNeedle.position.set(spX, b.height + 30.25, spZ);
      const spireRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.35, 0.16, 8, 20)),
        spineGlowMat,
      );
      spireRing.rotation.x = Math.PI * 0.5;
      spireRing.position.set(spX, b.height + 5.6, spZ);
      const summitBeacon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.45, 10, 8)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffedd5,
            emissive: 0xff6b2b,
            emissiveIntensity: 1.85,
          }),
        ),
      );
      summitBeacon.position.set(spX, b.height + 36.0, spZ); // 152 + 36 = 188m!
      bGroup.add(spirePodium, spireLower, spireMid, spireNeedle, spireRing, summitBeacon);

      // 5. Illuminated "BURJ NUSANTARA" Signage over South entrance & crown
      const bnCanvas = document.createElement('canvas');
      bnCanvas.width = 512;
      bnCanvas.height = 128;
      const bnCtx = bnCanvas.getContext('2d');
      if (bnCtx) {
        bnCtx.fillStyle = '#090f1d';
        bnCtx.fillRect(0, 0, 512, 128);
        bnCtx.strokeStyle = '#fbbf24';
        bnCtx.lineWidth = 6;
        bnCtx.strokeRect(6, 6, 500, 116);
        bnCtx.fillStyle = '#f8fafc';
        bnCtx.font = 'bold 42px Inter, system-ui, sans-serif';
        bnCtx.textAlign = 'center';
        bnCtx.textBaseline = 'middle';
        bnCtx.fillText('BURJ NUSANTARA', 256, 48);
        bnCtx.fillStyle = '#38bdf8';
        bnCtx.font = 'bold 22px Inter, system-ui, sans-serif';
        bnCtx.fillText('188M · WORLD TALLEST TOWER', 256, 92);
      }
      const bnTex = trackTex(new THREE.CanvasTexture(bnCanvas));
      bnTex.colorSpace = THREE.SRGBColorSpace;
      const bnSignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: bnTex,
          emissive: 0xe0f2fe,
          emissiveMap: bnTex,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        }),
      );
      const canopySign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.4, 1.32, 0.24)),
        bnSignMat,
      );
      canopySign.position.set(0, 5.15, b.depth * 0.5 + 1.15);
      const crownSign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(9.6, 2.1, 0.28)),
        bnSignMat,
      );
      crownSign.position.set(0, b.height - 4.2, 6.95);
      bGroup.add(canopySign, crownSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'megatall_taipei101') {
      // Sculpted 8-Tier Bamboo Pagoda Megatall Tower (Taipei 101: 136m Skydeck + 168m Pinnacle Spire)
      const jadeGlassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x6ee7b7,
          map: textures.buildingWindowMap,
          emissive: 0x0d9488,
          emissiveMap: textures.buildingWindowMap,
          emissiveIntensity: 0.28,
          roughness: 0.14,
          metalness: 0.65,
          clearcoat: 0.9,
          clearcoatRoughness: 0.08,
        }),
      );
      buildingWindowMats.push(jadeGlassMat as unknown as THREE.MeshStandardMaterial);

      const bronzeGoldMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xb45309,
          emissiveIntensity: 0.35,
          roughness: 0.28,
          metalness: 0.78,
        }),
      );
      const jadeSteelMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.82 }),
      );
      const pagodaTrimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.72,
          roughness: 0.22,
          metalness: 0.45,
        }),
      );

      // 1. Tapering Podium Base (0 .. 22m)
      const baseFrustum = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(5.6, 8.6, 22, 4)),
        jadeGlassMat,
      );
      baseFrustum.rotation.y = Math.PI * 0.25;
      baseFrustum.position.y = 11;
      baseFrustum.castShadow = enableShadows;
      baseFrustum.receiveShadow = enableShadows;
      bGroup.add(baseFrustum);

      const podiumCollar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(13.6, 0.7, 13.6)),
        jadeSteelMat,
      );
      podiumCollar.position.y = 0.35;
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.8, 0.3, 2.8)),
        bronzeGoldMat,
      );
      canopy.position.set(0, 3.85, b.depth * 0.5 + 0.6);
      bGroup.add(podiumCollar, canopy);

      // 2. 8 Stacked Outward-Flaring Bamboo Pagoda Modules (22m .. 122m)
      const moduleStartY = 22;
      const moduleH = 12.4;
      for (let m = 0; m < 8; m++) {
        const yMid = moduleStartY + (m + 0.5) * moduleH;
        const scaleShrink = 1 - m * 0.032;
        const rBot = 5.4 * scaleShrink;
        const rTop = 6.95 * scaleShrink;

        const seg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rTop, rBot, moduleH - 0.5, 4)),
          jadeGlassMat,
        );
        seg.rotation.y = Math.PI * 0.25;
        seg.position.y = yMid;
        if (m < 2) seg.castShadow = enableShadows;
        bGroup.add(seg);

        // Glowing pagoda cornice collar + corner ruyi scrolls at top of every tier
        const topRim = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rTop + 0.25, rTop + 0.15, 0.65, 4)),
          m % 2 === 0 ? pagodaTrimMat : bronzeGoldMat,
        );
        topRim.rotation.y = Math.PI * 0.25;
        topRim.position.y = yMid + moduleH * 0.5 - 0.1;
        bGroup.add(topRim);

        // Signature Giant Golden Ruyi Coin Medallion on lower waist
        if (m === 0) {
          for (const [mx, mz, ry] of [
            [0, 5.1, 0],
            [0, -5.1, Math.PI],
            [5.1, 0, Math.PI * 0.5],
            [-5.1, 0, -Math.PI * 0.5],
          ]) {
            const coin = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(1.45, 0.22, 8, 20)),
              bronzeGoldMat,
            );
            coin.position.set(mx, moduleStartY + 1.8, mz);
            coin.rotation.y = ry;
            bGroup.add(coin);
          }
        }
      }

      // 3. Upper Observatory Crown & Walkable 136m Skydeck Pad
      const crownBody = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(5.6, 5.1, 14.5, 8)),
        jadeGlassMat,
      );
      crownBody.position.y = 128.5;
      const crownPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(12.2, 1.4, 12.2)),
        jadeSteelMat,
      );
      crownPad.position.y = b.height - 0.7;
      crownPad.receiveShadow = enableShadows;
      bGroup.add(crownBody, crownPad);

      // 4. Stepped Observatory Spire to 168m on NW shoulder (-4.2, -4.2) clear of helipad & stairhouse
      const spX = -4.2;
      const spZ = -4.2;
      const spireBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.6, 8.0, 2.6)),
        jadeSteelMat,
      );
      spireBase.position.set(spX, b.height + 4.0, spZ);
      const spireMid = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.55, 1.15, 11.5, 8)),
        bronzeGoldMat,
      );
      spireMid.position.set(spX, b.height + 13.5, spZ);
      const spireNeedle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.35, 12.5, 8)),
        pagodaTrimMat,
      );
      spireNeedle.position.set(spX, b.height + 25.5, spZ);
      const beacon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.4, 10, 8)),
        trackMat(
          new THREE.MeshStandardMaterial({ color: 0x99f6e4, emissive: 0x10b981, emissiveIntensity: 1.85 }),
        ),
      );
      beacon.position.set(spX, b.height + 32.0, spZ); // 136 + 32 = 168m!
      bGroup.add(spireBase, spireMid, spireNeedle, beacon);

      // 5. Entrance Marquee Signage
      const tCanvas = document.createElement('canvas');
      tCanvas.width = 512;
      tCanvas.height = 128;
      const tCtx = tCanvas.getContext('2d');
      if (tCtx) {
        tCtx.fillStyle = '#042f2e';
        tCtx.fillRect(0, 0, 512, 128);
        tCtx.strokeStyle = '#fbbf24';
        tCtx.lineWidth = 6;
        tCtx.strokeRect(6, 6, 500, 116);
        tCtx.fillStyle = '#f8fafc';
        tCtx.font = 'bold 42px Inter, system-ui, sans-serif';
        tCtx.textAlign = 'center';
        tCtx.textBaseline = 'middle';
        tCtx.fillText('TAIPEI 101 TOWER', 256, 48);
        tCtx.fillStyle = '#5eead4';
        tCtx.font = 'bold 22px Inter, system-ui, sans-serif';
        tCtx.fillText('168M · BAMBOO SKYLINE & TMD', 256, 92);
      }
      const tTex = trackTex(new THREE.CanvasTexture(tCanvas));
      tTex.colorSpace = THREE.SRGBColorSpace;
      const tSignMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tTex, emissive: 0x99f6e4, emissiveMap: tTex, emissiveIntensity: 0.78 }),
      );
      const tSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.15, 0.22)), tSignMat);
      tSign.position.set(0, 4.7, b.depth * 0.5 + 0.9);
      bGroup.add(tSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'megatall_petronas') {
      // Sculpted Twin Octagonal-Star Petronas Towers + Double-Deck Skybridge + Twin 154m Spires
      const chromeSteelMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 }),
      );
      const petronasGlassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          map: textures.buildingWindowMap,
          emissive: 0x0284c7,
          emissiveMap: textures.buildingWindowMap,
          emissiveIntensity: 0.26,
          roughness: 0.14,
          metalness: 0.72,
          clearcoat: 0.9,
        }),
      );
      buildingWindowMats.push(petronasGlassMat as unknown as THREE.MeshStandardMaterial);

      const bridgeAccentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.72,
          roughness: 0.24,
          metalness: 0.55,
        }),
      );

      // 1. Suria Concourse Grand Podium uniting Twin Towers at Street Plaza (0 .. 11m)
      const suriaPodium = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(19.0, 9.5, 10.0)),
        petronasGlassMat,
      );
      suriaPodium.position.y = 4.75;
      suriaPodium.castShadow = enableShadows;
      suriaPodium.receiveShadow = enableShadows;
      const podiumCanopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(9.2, 0.34, 3.0)),
        chromeSteelMat,
      );
      podiumCanopy.position.set(0, 3.9, b.depth * 0.5 + 0.8);
      bGroup.add(suriaPodium, podiumCanopy);

      // 2. Twin Octagonal-Star Towers centered at x = -6.0 and x = +6.0
      const buildPetronasShaft = (tx: number) => {
        const tierHeights: Array<[number, number, number]> = [
          [0, 44, 4.15],
          [44, 78, 3.65],
          [78, 106, 3.1],
          [106, b.height, 2.55],
        ];
        for (const [y0, y1, rad] of tierHeights) {
          const th = y1 - y0;
          const midY = (y0 + y1) * 0.5;
          // Rotated dual square cores forming iconic 8-point Malaysian Islamic Rub el Hizb star
          const coreA = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(rad * 1.65, th, rad * 1.65)),
            petronasGlassMat,
          );
          coreA.position.set(tx, midY, 0);
          const coreB = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(rad * 1.65, th, rad * 1.65)),
            chromeSteelMat,
          );
          coreB.position.set(tx, midY, 0);
          coreB.rotation.y = Math.PI * 0.25;
          bGroup.add(coreA, coreB);

          // Metallic setback collar
          const collar = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(rad * 1.18, rad * 1.2, 0.65, 8)),
            chromeSteelMat,
          );
          collar.position.set(tx, y1 - 0.3, 0);
          bGroup.add(collar);
        }

        // Pinnacle Dome & Spire on NE/NW outer corners (leaving East tower center clear for Helipad)
        const spOffZ = -2.8;
        const spireBase = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.95, 1.75, 8.0, 8)),
          chromeSteelMat,
        );
        spireBase.position.set(tx, b.height + 4.0, spOffZ);
        const spireTip = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.65, 18.0, 8)),
          bridgeAccentMat,
        );
        spireTip.position.set(tx, b.height + 17.0, spOffZ);
        const spireLight = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.36, 8, 8)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.8 })),
        );
        spireLight.position.set(tx, b.height + 26.0, spOffZ); // 128 + 26 = 154m!
        bGroup.add(spireBase, spireTip, spireLight);
      };

      buildPetronasShaft(-6.0);
      buildPetronasShaft(6.0);

      // 3. Signature Double-Deck Skybridge at y = 52 .. 60m + Diagonal Arch Struts
      const skybridgeDeck1 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(11.4, 2.2, 3.6)),
        petronasGlassMat,
      );
      skybridgeDeck1.position.set(0, 54.0, 0);
      const skybridgeDeck2 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(11.4, 2.2, 3.6)),
        chromeSteelMat,
      );
      skybridgeDeck2.position.set(0, 56.6, 0);
      const skybridgeTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(11.6, 0.45, 3.8)),
        bridgeAccentMat,
      );
      skybridgeTrim.position.set(0, 58.0, 0);
      bGroup.add(skybridgeDeck1, skybridgeDeck2, skybridgeTrim);

      // Angled twin V-struts anchoring Skybridge down onto both towers at y = 38m -> 53m
      const strutLen = Math.hypot(6.0, 15.0);
      const strutSlope = Math.atan2(6.0, 15.0);
      const strutGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.42, strutLen, 8));
      const strutL = new THREE.Mesh(strutGeo, chromeSteelMat);
      strutL.position.set(-3.0, 45.5, 0);
      strutL.rotation.z = -strutSlope;
      const strutR = new THREE.Mesh(strutGeo, chromeSteelMat);
      strutR.position.set(3.0, 45.5, 0);
      strutR.rotation.z = strutSlope;
      bGroup.add(strutL, strutR);

      // 4. Walkable Upper Crown Linking Deck at y = 128m (supporting roof_petronas_twin_towers)
      const crownLink = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(18.8, 1.5, 9.2)),
        chromeSteelMat,
      );
      crownLink.position.y = b.height - 0.75;
      crownLink.receiveShadow = enableShadows;
      bGroup.add(crownLink);

      // 5. Entrance Marquee Signage
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 512;
      pCanvas.height = 128;
      const pCtx = pCanvas.getContext('2d');
      if (pCtx) {
        pCtx.fillStyle = '#0f172a';
        pCtx.fillRect(0, 0, 512, 128);
        pCtx.strokeStyle = '#38bdf8';
        pCtx.lineWidth = 6;
        pCtx.strokeRect(6, 6, 500, 116);
        pCtx.fillStyle = '#f8fafc';
        pCtx.font = 'bold 40px Inter, system-ui, sans-serif';
        pCtx.textAlign = 'center';
        pCtx.textBaseline = 'middle';
        pCtx.fillText('MENARA PETRONAS', 256, 48);
        pCtx.fillStyle = '#38bdf8';
        pCtx.font = 'bold 22px Inter, system-ui, sans-serif';
        pCtx.fillText('154M · TWIN TOWERS & SKYBRIDGE', 256, 92);
      }
      const pTex = trackTex(new THREE.CanvasTexture(pCanvas));
      pTex.colorSpace = THREE.SRGBColorSpace;
      const pSignMat = trackMat(
        new THREE.MeshStandardMaterial({ map: pTex, emissive: 0xbae6fd, emissiveMap: pTex, emissiveIntensity: 0.78 }),
      );
      const pSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 1.2, 0.22)), pSignMat);
      pSign.position.set(0, 4.9, b.depth * 0.5 + 1.0);
      bGroup.add(pSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'temple_borobudur') {
      // Monumental Volcanic Andesite Candi Borobudur (Stepped Terraces + Bell Stupas + Central Summit Dome)
      const andesiteDarkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94, metalness: 0.04 }),
      );
      const andesiteMidMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, metalness: 0.05 }),
      );
      const warmStoneMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.86 }),
      );
      const templeLanternMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.05 }),
      );

      // 1. 5 Receding Square Kamadhatu & Rupadhatu Terraces (0 .. 11.2m)
      const tiers: Array<[number, number, number]> = [
        [18.0, 2.2, 1.1],
        [16.0, 2.1, 3.25],
        [14.2, 2.1, 5.35],
        [12.4, 2.1, 7.45],
        [10.8, 2.1, 9.55],
      ];
      const miniStupaGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.72, 8));
      for (let ti = 0; ti < tiers.length; ti++) {
        const [tw, th, ty] = tiers[ti];
        const slab = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(tw, th, tw)),
          ti % 2 === 0 ? andesiteDarkMat : andesiteMidMat,
        );
        slab.position.y = ty;
        slab.castShadow = enableShadows;
        slab.receiveShadow = enableShadows;
        bGroup.add(slab);

        // Decorative corner mini stupas on every terrace edge
        const half = tw * 0.5 - 0.38;
        for (const [sx, sz] of [
          [-half, -half],
          [half, -half],
          [-half, half],
          [half, half],
        ]) {
          const ms = new THREE.Mesh(miniStupaGeo, warmStoneMat);
          ms.position.set(sx, ty + th * 0.5 + 0.34, sz);
          bGroup.add(ms);
        }
      }

      // 2. North Entrance Sanctuary Portal (facing Central Plaza at -Z) + Cardinal Relief Stair Projections
      for (const [px, pz, rot] of [
        [0, -9.05, 0],
        [0, 9.05, Math.PI],
        [9.05, 0, -Math.PI * 0.5],
        [-9.05, 0, Math.PI * 0.5],
      ]) {
        const gateArch = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(3.1, 3.6, 0.9)),
          andesiteMidMat,
        );
        gateArch.position.set(px, 1.8, pz);
        gateArch.rotation.y = rot;
        bGroup.add(gateArch);
      }
      const lanternGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 8));
      for (const lx of [-2.2, 2.2]) {
        const lt = new THREE.Mesh(lanternGeo, templeLanternMat);
        lt.position.set(lx, 2.9, -9.4);
        bGroup.add(lt);
      }

      // 3. 3 Circular Arupadhatu Upper Terraces (11.2 .. 14.0m) + Walkable Summit Deck
      for (const [rad, ch, cy] of [
        [5.6, 1.1, 11.15],
        [4.5, 1.1, 12.25],
        [3.4, 1.1, 13.35],
      ]) {
        const circ = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rad, rad + 0.25, ch, 24)),
          warmStoneMat,
        );
        circ.position.y = cy;
        circ.receiveShadow = enableShadows;
        bGroup.add(circ);
      }

      // Ring of 16 Perforated Bell-Shaped Stupas ("Stupa Berterawang") around upper terraces
      const stupaDrumGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 0.78, 10));
      const stupaDomeGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
      const stupaSpireGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.52, 8));
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const r = 4.95;
        const sx = Math.cos(ang) * r;
        const sz = Math.sin(ang) * r;
        const drum = new THREE.Mesh(stupaDrumGeo, andesiteMidMat);
        drum.position.set(sx, 12.05, sz);
        const dome = new THREE.Mesh(stupaDomeGeo, warmStoneMat);
        dome.position.set(sx, 12.42, sz);
        const harmika = new THREE.Mesh(stupaSpireGeo, andesiteDarkMat);
        harmika.position.set(sx, 12.92, sz);
        bGroup.add(drum, dome, harmika);
      }

      // Central Grand Summit Stupa rising cleanly above Walkable Summit Pad (14.0 .. 18.4m)
      const mainBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.7, 2.15, 1.8, 16)),
        andesiteMidMat,
      );
      mainBase.position.y = b.height + 0.9;
      const mainDome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        warmStoneMat,
      );
      mainDome.position.y = b.height + 1.75;
      const mainFinial = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.42, 1.8, 10)),
        andesiteDarkMat,
      );
      mainFinial.position.y = b.height + 3.9; // ~18.2m apex!
      bGroup.add(mainBase, mainDome, mainFinial);

      group.add(bGroup);
      return;
    }

    if (b.style === 'military_hq') {
      const milWallMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.72, metalness: 0.22 }),
      );
      const milTrimMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 }),
      );
      const milBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)), milWallMat);
      milBody.position.y = b.height * 0.5;
      milBody.castShadow = enableShadows;
      milBody.receiveShadow = enableShadows;
      bGroup.add(milBody);

      // Tactical armor buttress ribs & command bunker parapet
      const ribGeo = trackGeo(new THREE.BoxGeometry(0.55, b.height + 0.4, 0.65));
      for (const rx of [-b.width * 0.42, 0, b.width * 0.42]) {
        const ribN = new THREE.Mesh(ribGeo, milTrimMat);
        ribN.position.set(rx, b.height * 0.5, -b.depth * 0.5 - 0.15);
        const ribS = new THREE.Mesh(ribGeo, milTrimMat);
        ribS.position.set(rx, b.height * 0.5, b.depth * 0.5 + 0.15);
        bGroup.add(ribN, ribS);
      }
      const glassStrip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.76, 1.55, b.depth + 0.2)),
        modernCurtainGlassMat,
      );
      glassStrip.position.y = 5.4;
      const rooftopComm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 2.1, 3.6)), milTrimMat);
      rooftopComm.position.set(-2.5, b.height + 1.05, 0);
      const commMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.2, 4.5, 8)), sleekAluminumMat);
      commMast.position.set(-2.5, b.height + 4.0, 0);
      bGroup.add(glassStrip, rooftopComm, commMast);

      // Signboard above North Entrance
      const mCanvas = document.createElement('canvas');
      mCanvas.width = 512;
      mCanvas.height = 128;
      const mCtx = mCanvas.getContext('2d');
      if (mCtx) {
        mCtx.fillStyle = '#182217';
        mCtx.fillRect(0, 0, 512, 128);
        mCtx.strokeStyle = '#facc15';
        mCtx.lineWidth = 6;
        mCtx.strokeRect(6, 6, 500, 116);
        mCtx.fillStyle = '#fde047';
        mCtx.font = 'bold 34px Inter, system-ui, sans-serif';
        mCtx.textAlign = 'center';
        mCtx.textBaseline = 'middle';
        mCtx.fillText('MARKAS MILITER GARUDA', 256, 46);
        mCtx.fillStyle = '#e2e8f0';
        mCtx.font = 'bold 20px Inter, system-ui, sans-serif';
        mCtx.fillText('KOMANDO PERTAHANAN · ZONA TERBATAS', 256, 92);
      }
      const mTex = trackTex(new THREE.CanvasTexture(mCanvas));
      mTex.colorSpace = THREE.SRGBColorSpace;
      const mSign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.8, 1.3, 0.22)),
        trackMat(new THREE.MeshStandardMaterial({ map: mTex, emissive: 0xfef9c3, emissiveMap: mTex, emissiveIntensity: 0.45 })),
      );
      mSign.rotation.y = Math.PI;
      mSign.position.set(0, 4.2, -b.depth * 0.5 - 0.16);
      bGroup.add(mSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'school_campus') {
      const schWallMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.55, metalness: 0.08 }),
      );
      const schRoofMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65, metalness: 0.12 }),
      );
      const schAccentMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.35, metalness: 0.35 }),
      );
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)), schWallMat);
      body.position.y = b.height * 0.5;
      body.castShadow = enableShadows;
      body.receiveShadow = enableShadows;
      bGroup.add(body);

      // Stepped Nusantara hipped school roof + sunny hallway colonnade
      const hipRoof = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.8, b.width * 0.62, 3.2, 4)),
        schRoofMat,
      );
      hipRoof.rotation.y = Math.PI * 0.25;
      hipRoof.scale.set(1.25, 1, b.depth / b.width);
      hipRoof.position.y = b.height + 1.5;
      hipRoof.castShadow = enableShadows;
      bGroup.add(hipRoof);

      for (const fy of [3.2, 6.8]) {
        const winBand = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.width + 0.18, 1.45, b.depth + 0.18)),
          modernCurtainGlassMat,
        );
        winBand.position.y = fy;
        const trimBand = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.width + 0.34, 0.28, b.depth + 0.34)),
          schAccentMat,
        );
        trimBand.position.y = fy - 0.9;
        bGroup.add(winBand, trimBand);
      }

      const sCanvas = document.createElement('canvas');
      sCanvas.width = 512;
      sCanvas.height = 128;
      const sCtx = sCanvas.getContext('2d');
      if (sCtx) {
        sCtx.fillStyle = '#1e3a8a';
        sCtx.fillRect(0, 0, 512, 128);
        sCtx.strokeStyle = '#facc15';
        sCtx.lineWidth = 6;
        sCtx.strokeRect(6, 6, 500, 116);
        sCtx.fillStyle = '#ffffff';
        sCtx.font = 'bold 34px Inter, system-ui, sans-serif';
        sCtx.textAlign = 'center';
        sCtx.textBaseline = 'middle';
        sCtx.fillText('SEKOLAH SD · SMP · SMA', 256, 46);
        sCtx.fillStyle = '#fde047';
        sCtx.font = 'bold 22px Inter, system-ui, sans-serif';
        sCtx.fillText('KAMPUS TERPADU NUSANTARA', 256, 92);
      }
      const sTex = trackTex(new THREE.CanvasTexture(sCanvas));
      sTex.colorSpace = THREE.SRGBColorSpace;
      const sSignW = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 1.25, 6.8)),
        trackMat(new THREE.MeshStandardMaterial({ map: sTex, emissive: 0xe0f2fe, emissiveMap: sTex, emissiveIntensity: 0.55 })),
      );
      sSignW.position.set(-b.width * 0.5 - 0.16, 4.4, 0);
      bGroup.add(sSignW);

      group.add(bGroup);
      return;
    }

    if (b.style === 'university') {
      const uniStoneMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.45, metalness: 0.12 }),
      );
      const uniAccentMat = trackMat(
        new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.25, metalness: 0.65 }),
      );
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)), uniStoneMat);
      body.position.y = b.height * 0.5;
      body.castShadow = enableShadows;
      body.receiveShadow = enableShadows;
      bGroup.add(body);

      const atrium = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.65, b.height * 0.78, b.depth + 0.16)),
        modernCurtainGlassMat,
      );
      atrium.position.y = b.height * 0.44;
      bGroup.add(atrium);

      // Classical Campus Columns & Pediment / Dome Crown
      const colGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.34, b.height * 0.86, 10));
      for (const cx of [-b.width * 0.38, -b.width * 0.16, b.width * 0.16, b.width * 0.38]) {
        const colN = new THREE.Mesh(colGeo, sleekAluminumMat);
        colN.position.set(cx, b.height * 0.43, -b.depth * 0.5 - 0.35);
        const colS = new THREE.Mesh(colGeo, sleekAluminumMat);
        colS.position.set(cx, b.height * 0.43, b.depth * 0.5 + 0.35);
        bGroup.add(colN, colS);
      }
      const frieze = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.9, 0.75, b.depth + 0.9)),
        uniAccentMat,
      );
      frieze.position.y = b.height - 0.35;
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(Math.min(b.width, b.depth) * 0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        uniAccentMat,
      );
      dome.position.y = b.height + 0.05;
      bGroup.add(frieze, dome);

      const uCanvas = document.createElement('canvas');
      uCanvas.width = 512;
      uCanvas.height = 128;
      const uCtx = uCanvas.getContext('2d');
      if (uCtx) {
        uCtx.fillStyle = '#0f172a';
        uCtx.fillRect(0, 0, 512, 128);
        uCtx.strokeStyle = '#38bdf8';
        uCtx.lineWidth = 6;
        uCtx.strokeRect(6, 6, 500, 116);
        uCtx.fillStyle = '#ffffff';
        uCtx.font = 'bold 34px Inter, system-ui, sans-serif';
        uCtx.textAlign = 'center';
        uCtx.textBaseline = 'middle';
        uCtx.fillText(b.id === 'edu_university_lib' ? 'PERPUSTAKAAN PUSAT' : 'UNIVERSITAS CENDEKIA', 256, 46);
        uCtx.fillStyle = '#7dd3fc';
        uCtx.font = 'bold 20px Inter, system-ui, sans-serif';
        uCtx.fillText('PENDIDIKAN TINGGI · RISET & SAINS', 256, 92);
      }
      const uTex = trackTex(new THREE.CanvasTexture(uCanvas));
      uTex.colorSpace = THREE.SRGBColorSpace;
      const uSignMat = trackMat(
        new THREE.MeshStandardMaterial({ map: uTex, emissive: 0xbae6fd, emissiveMap: uTex, emissiveIntensity: 0.6 }),
      );
      const uSign = new THREE.Mesh(
        trackGeo(b.id === 'edu_university_lib' ? new THREE.BoxGeometry(0.22, 1.25, 6.2) : new THREE.BoxGeometry(6.8, 1.25, 0.22)),
        uSignMat,
      );
      if (b.id === 'edu_university_lib') {
        uSign.position.set(-b.width * 0.5 - 0.18, 4.4, 0);
      } else {
        uSign.rotation.y = Math.PI;
        uSign.position.set(0, 4.5, -b.depth * 0.5 - 0.52);
      }
      bGroup.add(uSign);

      group.add(bGroup);
      return;
    }

    if (b.style === 'zoo_oceanarium') {
      const ocBaseMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.36, metalness: 0.45 }),
      );
      const ocGlassMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.34,
          roughness: 0.12,
          metalness: 0.62,
          transparent: true,
          opacity: 0.86,
        }),
      );
      const ocWaveMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.35 }),
      );

      // Lower stone-and-glass marine exhibition hall
      const lowerHull = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width, 5.4, b.depth)),
        ocGlassMat,
      );
      lowerHull.position.y = 2.7;
      lowerHull.castShadow = enableShadows;
      lowerHull.receiveShadow = enableShadows;
      bGroup.add(lowerHull);

      const plinthTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.6, 0.75, b.depth + 0.6)),
        ocBaseMat,
      );
      plinthTrim.position.y = 0.38;
      bGroup.add(plinthTrim);

      const midBelt = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.75, 0.48, b.depth + 0.75)),
        ocWaveMat,
      );
      midBelt.position.y = 5.45;
      bGroup.add(midBelt);

      // Panoramic curved Ocean Bio-Dome rising cleanly above Level 2 mezzanine
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(6.8, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        ocGlassMat,
      );
      dome.scale.set(1.38, 0.78, 0.92);
      dome.position.y = 5.5;
      dome.castShadow = enableShadows;
      bGroup.add(dome);

      // Sculpted white architectural wave ribs flanking facade
      const ribGeo = trackGeo(new THREE.BoxGeometry(0.42, 6.1, 0.55));
      for (const rx of [-b.width * 0.44, -b.width * 0.22, b.width * 0.22, b.width * 0.44]) {
        const rN = new THREE.Mesh(ribGeo, ocWaveMat);
        rN.position.set(rx, 3.05, -b.depth * 0.5 - 0.14);
        const rS = new THREE.Mesh(ribGeo, ocWaveMat);
        rS.position.set(rx, 3.05, b.depth * 0.5 + 0.14);
        bGroup.add(rN, rS);
      }

      // North Entrance Canopy facing Taman Margasatwa promenade
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.2, 0.24, 2.4)),
        ocWaveMat,
      );
      canopy.position.set(0, 3.5, -b.depth * 0.5 - 1.15);
      bGroup.add(canopy);

      const oCanvas = document.createElement('canvas');
      oCanvas.width = 768;
      oCanvas.height = 160;
      const oCtx = oCanvas.getContext('2d');
      if (oCtx) {
        oCtx.fillStyle = '#082f49';
        oCtx.fillRect(0, 0, 768, 160);
        oCtx.strokeStyle = '#38bdf8';
        oCtx.lineWidth = 7;
        oCtx.strokeRect(8, 8, 752, 144);
        oCtx.fillStyle = '#e0f2fe';
        oCtx.font = 'bold 42px Inter, system-ui, sans-serif';
        oCtx.textAlign = 'center';
        oCtx.textBaseline = 'middle';
        oCtx.fillText('OSEANARIUM & BAWAH LAUT', 384, 58);
        oCtx.fillStyle = '#7dd3fc';
        oCtx.font = 'bold 23px Inter, system-ui, sans-serif';
        oCtx.fillText('TEROWONGAN AKUARIUM 360° · KOLEKSI SATWA LAUT', 384, 114);
      }
      const oTex = trackTex(new THREE.CanvasTexture(oCanvas));
      oTex.colorSpace = THREE.SRGBColorSpace;
      const oSign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.6, 1.48, 0.24)),
        trackMat(
          new THREE.MeshStandardMaterial({
            map: oTex,
            emissive: 0xbae6fd,
            emissiveMap: oTex,
            emissiveIntensity: 0.65,
          }),
        ),
      );
      oSign.rotation.y = Math.PI;
      oSign.position.set(0, 4.48, -b.depth * 0.5 - 0.25);
      bGroup.add(oSign);

      group.add(bGroup);
      return;
    }

    // Skyscrapers, Offices, and Coastal Restaurants
    const lobbyH = Math.min(3.8, b.height * 0.24);
    const upperH = b.height - lobbyH;
    const isEnterable = enterableBuildingIds.has(b.id);
    const decorativeBaseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7e8791, roughness: 0.85, metalness: 0.08 }),
    );

    const lobby = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.width, lobbyH, b.depth)),
      b.style === 'restaurant' ? windowGlowMat : isEnterable ? modernCurtainGlassMat : glassLobbyMat,
    );
    lobby.position.y = lobbyH * 0.5;
    lobby.castShadow = enableShadows;
    lobby.receiveShadow = enableShadows;
    bGroup.add(lobby);

    // Modern cantilevered glass & anodized-metal entrance canopy
    if (isEnterable || b.style === 'skyscraper' || b.style === 'office') {
      const lobbyCanopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(Math.min(b.width * 0.54, 6.2), 0.16, 1.75)),
        sleekAluminumMat,
      );
      lobbyCanopy.position.set(0, Math.min(3.35, lobbyH - 0.15), b.depth * 0.5 + 0.85);
      bGroup.add(lobbyCanopy);
    }

    const cornice = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.width + 0.55, 0.34, b.depth + 0.55)),
      sleekAluminumMat,
    );
    cornice.position.y = lobbyH + 0.17;
    bGroup.add(cornice);

    const tex = b.style === 'restaurant' ? textures.commercialFacadeMap : textures.buildingWindowMap;
    const shaftMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: b.primaryColor,
        map: tex,
        emissive: 0xbae6fd,
        emissiveMap: tex,
        emissiveIntensity: 0.11,
        roughness: 0.2,
        metalness: 0.58,
      }),
    );
    buildingWindowMats.push(shaftMat);

    const mainH = b.hasSetback ? upperH * 0.74 : Math.max(1.2, upperH - 0.4);
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.width - 0.12, mainH, b.depth - 0.12)),
      shaftMat,
    );
    shaft.position.y = lobbyH + 0.4 + mainH * 0.5;
    shaft.castShadow = enableShadows;
    shaft.receiveShadow = enableShadows;
    bGroup.add(shaft);

    const roofY = lobbyH + 0.4 + mainH;
    const isRooftopBuilding = layout.rooftops.some((r) => r.buildingId === b.id);
    const accentTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.24, metalness: 0.68 }),
    );
    const glowFinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: b.accentColor,
        emissive: b.accentColor,
        emissiveIntensity: 0.48,
        roughness: 0.25,
        metalness: 0.45,
      }),
    );

    // Non-flat architectural corner pilasters, vertical curtain-wall mullions & multi-tier belt courses on offices & skyscrapers
    if (b.style === 'skyscraper' || b.style === 'office') {
      const pilGeo = trackGeo(
        new THREE.CylinderGeometry(
          b.style === 'skyscraper' ? 0.42 : 0.32,
          b.style === 'skyscraper' ? 0.72 : 0.42,
          mainH + 0.6,
          8,
        ),
      );
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pil = new THREE.Mesh(pilGeo, accentTrimMat);
          pil.position.set(sx * (b.width * 0.49), lobbyH + 0.4 + mainH * 0.5, sz * (b.depth * 0.49));
          bGroup.add(pil);
        }
      }
      if (mainH > 9) {
        const mullionGeo = trackGeo(new THREE.BoxGeometry(0.18, mainH, 0.22));
        for (const mx of [-b.width * 0.24, 0, b.width * 0.24]) {
          const mF = new THREE.Mesh(mullionGeo, accentTrimMat);
          mF.position.set(mx, lobbyH + 0.4 + mainH * 0.5, b.depth * 0.5 + 0.02);
          const mB = new THREE.Mesh(mullionGeo, accentTrimMat);
          mB.position.set(mx, lobbyH + 0.4 + mainH * 0.5, -b.depth * 0.5 - 0.02);
          bGroup.add(mF, mB);
        }
        const beltStep = mainH > 20 ? 7.4 : 4.2;
        for (let by = lobbyH + beltStep; by < roofY - 1.8; by += beltStep) {
          const belt = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(b.width + 0.52, 0.3, b.depth + 0.52)),
            accentTrimMat,
          );
          belt.position.y = by;
          bGroup.add(belt);
        }
      }

      // Illuminated sky-collar and Nusantara cultural spire crown on Nusantara / Grand Hotel towers
      const isNusaTower =
        b.id.startsWith('c5_menara_') ||
        b.id.startsWith('c6_menara_') ||
        b.id.startsWith('c7_sanur_') ||
        b.id.startsWith('c8_menara_');
      const isGrandHotel = b.id.includes('grand_hotel') || b.id.includes('hotel_indonesia') || b.id.includes('resort_tower') || b.id.includes('grand_tower');
      if (isNusaTower) {
        const collar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.width + 0.72, 0.52, b.depth + 0.72)),
          glowFinMat,
        );
        collar.position.y = roofY - 1.4;
        bGroup.add(collar);
        // Corner Nusantara corner-finiels (kept clear of center rooftop stairhouse/deck)
        const finSpireGeo = trackGeo(new THREE.ConeGeometry(0.45, 2.4, 4));
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const sp = new THREE.Mesh(finSpireGeo, accentTrimMat);
            sp.rotation.y = Math.PI * 0.25;
            sp.position.set(sx * (b.width * 0.46), roofY + 1.2, sz * (b.depth * 0.46));
            bGroup.add(sp);
          }
        }
      } else if (isGrandHotel) {
        const skyRing = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(b.width + 0.66, 0.46, b.depth + 0.66)),
          glowFinMat,
        );
        skyRing.position.y = roofY - 1.8;
        bGroup.add(skyRing);
      }
    } else if (b.style === 'restaurant') {
      // Sculpted patio pergola frame + side planters on restaurants/cafes
      const roofTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.65, 0.36, b.depth + 0.65)),
        accentTrimMat,
      );
      roofTrim.position.y = roofY + 0.18;
      bGroup.add(roofTrim);
    }

    if (!isRooftopBuilding) {
      const parapet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width + 0.18, 0.5, b.depth + 0.18)),
        darkMetalMat,
      );
      parapet.position.y = roofY + 0.25;
      bGroup.add(parapet);
    }

    if (b.hasSetback) {
      const setH = upperH * 0.26;
      const setback = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.68, setH, b.depth * 0.68)),
        shaftMat,
      );
      setback.position.y = roofY + 0.5 + setH * 0.5;
      setback.castShadow = enableShadows;
      bGroup.add(setback);

      const crown = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.74, 0.52, b.depth * 0.74)),
        accentTrimMat,
      );
      crown.position.y = roofY + 0.5 + setH + 0.26;
      bGroup.add(crown);

      if (b.hasSpire) {
        const spireBase = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.1, 1.8, 3.2, 8)),
          darkMetalMat,
        );
        spireBase.position.y = roofY + 0.5 + setH + 2.0;
        bGroup.add(spireBase);

        const mast = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.12, 0.38, 10.5, 8)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.25, metalness: 0.85 })),
        );
        mast.position.y = roofY + 0.5 + setH + 8.5;
        bGroup.add(mast);

        const beacon = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.34, 10, 8)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xffa73b,
              emissive: 0xff8c24,
              emissiveIntensity: 1.5,
            }),
          ),
        );
        beacon.position.y = roofY + 0.5 + setH + 13.8;
        bGroup.add(beacon);
      }
    } else if (b.id === 'freedom_tower') {
      // Iconic CITY TOWER: Art-Deco vertical glowing ribs, octagonal crown gallery collar, colonnade portico, corner spire & CITY TOWER signs
      const finGeo = trackGeo(new THREE.BoxGeometry(0.42, mainH * 0.88, 0.55));
      for (const fx of [-b.width * 0.24, b.width * 0.24]) {
        const finS = new THREE.Mesh(finGeo, glowFinMat);
        finS.position.set(fx, lobbyH + 0.4 + mainH * 0.5, b.depth * 0.5 + 0.16);
        const finN = new THREE.Mesh(finGeo, glowFinMat);
        finN.position.set(fx, lobbyH + 0.4 + mainH * 0.5, -b.depth * 0.5 - 0.16);
        bGroup.add(finS, finN);
      }
      const crownRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(b.width * 0.54, 0.32, 8, 8)),
        glowFinMat,
      );
      crownRing.rotation.x = Math.PI * 0.5;
      crownRing.rotation.z = Math.PI / 8;
      crownRing.position.y = roofY - 2.6;
      bGroup.add(crownRing);

      // Colonnade entrance portico pillars flanking South doorway
      const portColGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, lobbyH + 0.4, 10));
      for (const cx of [-2.8, 2.8]) {
        const col = new THREE.Mesh(portColGeo, accentTrimMat);
        col.position.set(cx, (lobbyH + 0.4) * 0.5, b.depth * 0.5 + 1.05);
        bGroup.add(col);
      }

      const spireX = 4.7;
      const spireZ = -5.0;
      const spireBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.55, 0.9, 1.8, 8)),
        darkMetalMat,
      );
      spireBase.position.set(spireX, roofY + 3.8, spireZ);
      const mast = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.24, 9.2, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.25, metalness: 0.85 })),
      );
      mast.position.set(spireX, roofY + 8.8, spireZ);
      const beacon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.32, 10, 8)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffa73b,
            emissive: 0xff8c24,
            emissiveIntensity: 1.6,
          }),
        ),
      );
      beacon.position.set(spireX, roofY + 13.6, spireZ);
      bGroup.add(spireBase, mast, beacon);

      const signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 128;
      const sCtx = signCanvas.getContext('2d');
      if (sCtx) {
        sCtx.fillStyle = '#0f172a';
        sCtx.fillRect(0, 0, 512, 128);
        sCtx.strokeStyle = '#f59e0b';
        sCtx.lineWidth = 6;
        sCtx.strokeRect(6, 6, 500, 116);
        sCtx.fillStyle = '#f8fafc';
        sCtx.font = 'bold 62px Inter, system-ui, sans-serif';
        sCtx.textAlign = 'center';
        sCtx.textBaseline = 'middle';
        sCtx.fillText('CITY TOWER', 256, 66);
      }
      const signTex = trackTex(new THREE.CanvasTexture(signCanvas));
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: signTex,
          emissive: 0xfef3c7,
          emissiveMap: signTex,
          emissiveIntensity: 0.78,
          roughness: 0.35,
        }),
      );
      const crownSignS = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.68, 1.85, 0.24)),
        signMat,
      );
      crownSignS.position.set(0, roofY - 1.35, b.depth * 0.5 + 0.06);
      const crownSignE = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 1.85, b.depth * 0.68)),
        signMat,
      );
      crownSignE.position.set(b.width * 0.5 + 0.06, roofY - 1.35, 0);
      const lobbySign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.4, 0.92, 0.22)),
        signMat,
      );
      lobbySign.position.set(0, 3.65, b.depth * 0.5 + 0.26);
      bGroup.add(crownSignS, crownSignE, lobbySign);
    } else if (b.id === 'c2_emerald_tower') {
      // Sculpted Emerald Sky Tower: Curved Sail Wing Fins + Halo Ring + Corner Beacon Spire
      const sailShape = new THREE.Shape();
      sailShape.moveTo(0, 0);
      sailShape.lineTo(2.4, 0);
      sailShape.quadraticCurveTo(2.8, mainH * 0.55, 0.2, mainH + 1.5);
      sailShape.lineTo(0, mainH + 1.5);
      sailShape.closePath();
      const sailGeo = trackGeo(
        new THREE.ExtrudeGeometry(sailShape, { depth: 0.45, bevelEnabled: false, curveSegments: 12 }),
      );
      sailGeo.translate(0, 0, -0.225);
      const angles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25];
      for (const ang of angles) {
        const sail = new THREE.Mesh(sailGeo, glowFinMat);
        sail.position.set(Math.cos(ang) * (b.width * 0.46), lobbyH + 0.4, Math.sin(ang) * (b.depth * 0.46));
        sail.rotation.y = -ang;
        bGroup.add(sail);
      }
      const ecoHalo = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(b.width * 0.56, 0.28, 8, 24)),
        glowFinMat,
      );
      ecoHalo.rotation.x = Math.PI * 0.5;
      ecoHalo.position.y = roofY - 2.2;
      bGroup.add(ecoHalo);

      const spireX = 4.2;
      const spireZ = -4.8;
      const spireMast = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.28, 9.0, 8)),
        accentTrimMat,
      );
      spireMast.position.set(spireX, roofY + 7.2, spireZ);
      const beacon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.32, 10, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.5 })),
      );
      beacon.position.set(spireX, roofY + 11.9, spireZ);
      bGroup.add(spireMast, beacon);
    } else if (b.id === 'c3_aero_observatory') {
      // Sculpted Aero Observatory Tower: Cantilevered Saucer Observation Pod + Glowing Orbital Ring + Rotating Astronomical Dome
      const saucerPts = [
        new THREE.Vector2(4.2, 0),
        new THREE.Vector2(8.8, 1.4),
        new THREE.Vector2(9.2, 2.3),
        new THREE.Vector2(6.8, 3.2),
      ];
      const saucerPod = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(saucerPts, 20)),
        accentTrimMat,
      );
      saucerPod.position.y = roofY - 5.2;
      bGroup.add(saucerPod);

      const orbitalRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(9.45, 0.25, 8, 28)),
        glowFinMat,
      );
      orbitalRing.rotation.x = Math.PI * 0.5;
      orbitalRing.position.y = roofY - 3.0;
      bGroup.add(orbitalRing);

      // Rotating Astronomical Observatory Dome on corner stairhouse
      const domeGroup = new THREE.Group();
      domeGroup.position.set(4.2, roofY + 3.0, -5.0);
      const domeMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.5 })),
      );
      const scopeBarrel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 1.85, 10)),
        darkMetalMat,
      );
      scopeBarrel.rotation.x = Math.PI * 0.28;
      scopeBarrel.position.set(0, 0.95, 0.9);
      domeGroup.add(domeMesh, scopeBarrel);
      bGroup.add(domeGroup);
      landmarkSpinners.push({ obj: domeGroup, speed: 0.45 });
    } else if (b.id === 'c4_golden_spire') {
      // Iconic Golden Horizon Spire: Twin Curved Golden Arches + Solar Halo Crown + Corner Spire + GOLDEN SPIRE Sign
      const archCurveL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-b.width * 0.58, 0, 0),
        new THREE.Vector3(-b.width * 0.68, mainH * 0.55, 0),
        new THREE.Vector3(-b.width * 0.36, roofY - 2.0, 0),
      ]);
      const archCurveR = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.width * 0.58, 0, 0),
        new THREE.Vector3(b.width * 0.68, mainH * 0.55, 0),
        new THREE.Vector3(b.width * 0.36, roofY - 2.0, 0),
      ]);
      const archL = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(archCurveL, 18, 0.42, 8, false)), glowFinMat);
      const archR = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(archCurveR, 18, 0.42, 8, false)), glowFinMat);
      bGroup.add(archL, archR);

      const solarRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(b.width * 0.56, 0.3, 8, 24)),
        glowFinMat,
      );
      solarRing.rotation.x = Math.PI * 0.5;
      solarRing.position.y = roofY - 2.4;
      bGroup.add(solarRing);

      const spireMast = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.28, 9.5, 8)),
        accentTrimMat,
      );
      spireMast.position.set(4.2, roofY + 7.4, -5.0);
      const beacon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.34, 10, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.55 })),
      );
      beacon.position.set(4.2, roofY + 12.2, -5.0);
      bGroup.add(spireMast, beacon);

      const gsCanvas = document.createElement('canvas');
      gsCanvas.width = 512;
      gsCanvas.height = 128;
      const gCtx = gsCanvas.getContext('2d');
      if (gCtx) {
        gCtx.fillStyle = '#0f172a';
        gCtx.fillRect(0, 0, 512, 128);
        gCtx.strokeStyle = '#eab308';
        gCtx.lineWidth = 6;
        gCtx.strokeRect(6, 6, 500, 116);
        gCtx.fillStyle = '#fef08a';
        gCtx.font = 'bold 54px Inter, system-ui, sans-serif';
        gCtx.textAlign = 'center';
        gCtx.textBaseline = 'middle';
        gCtx.fillText('GOLDEN SPIRE', 256, 66);
      }
      const gsTex = trackTex(new THREE.CanvasTexture(gsCanvas));
      gsTex.colorSpace = THREE.SRGBColorSpace;
      const gsSignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: gsTex,
          emissive: 0xfef08a,
          emissiveMap: gsTex,
          emissiveIntensity: 0.72,
          roughness: 0.35,
        }),
      );
      const crownSignS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width * 0.68, 1.75, 0.24)), gsSignMat);
      crownSignS.position.set(0, roofY - 1.35, b.depth * 0.5 + 0.06);
      bGroup.add(crownSignS);
    } else if (!isRooftopBuilding) {
      const hvac = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.36, 1.05, b.depth * 0.28)),
        sleekAluminumMat,
      );
      hvac.position.set(-b.width * 0.16, roofY + 0.8, -b.depth * 0.14);
      const solarRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.38, 0.1, b.depth * 0.32)),
        modernSolarPanelMat,
      );
      solarRoof.position.set(b.width * 0.18, roofY + 0.62, b.depth * 0.14);
      solarRoof.rotation.x = 0.2;
      bGroup.add(hvac, solarRoof);
    }

    if (b.hasAwning) {
      const awning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.78, 0.16, 1.65)),
        sleekAluminumMat,
      );
      awning.position.set(0, 3.1, b.depth * 0.5 + 0.82);
      awning.rotation.x = 0.1;
      bGroup.add(awning);
    }

    group.add(bGroup);
  };

  layout.buildings.forEach(buildUrbanBuilding);

  // 7. Composite 3D Modern Tropical Residential Villas
  const buildHouse = (h: HouseSpec) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(h.x, layout.sidewalkHeight, h.z);
    hGroup.rotation.y = h.facing;

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: h.wallColor, roughness: 0.48, metalness: 0.08 }),
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: h.roofColor, roughness: 0.36, metalness: 0.42 }),
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: h.trimColor, roughness: 0.34, metalness: 0.28 }),
    );

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(h.width + 0.32, 0.36, h.depth + 0.32)),
      sleekAluminumMat,
    );
    plinth.position.y = 0.18;
    hGroup.add(plinth);

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(h.width, h.wallHeight, h.depth)),
      wallMat,
    );
    body.position.y = 0.36 + h.wallHeight * 0.5;
    body.castShadow = enableShadows;
    body.receiveShadow = enableShadows;
    hGroup.add(body);

    // Modern cantilevered slab eave between floors + warm vertical timber-bronze corner accent fins
    const eyebrowSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(h.width + 0.68, 0.18, h.depth + 0.68)),
      sleekAluminumMat,
    );
    eyebrowSlab.position.y = 0.36 + h.wallHeight * 0.55;
    hGroup.add(eyebrowSlab);

    const finGeo = trackGeo(new THREE.BoxGeometry(0.16, h.wallHeight, 0.38));
    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, bronzeFinMat);
      fin.position.set(sx * (h.width * 0.49), 0.36 + h.wallHeight * 0.5, -h.depth * 0.48);
      hGroup.add(fin);
    }

    const overhang = 0.54;
    const halfW = h.width * 0.5 + overhang;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-halfW, 0);
    roofShape.lineTo(0, h.roofHeight * 0.82);
    roofShape.lineTo(halfW, 0);
    roofShape.closePath();

    const roofGeo = trackGeo(
      new THREE.ExtrudeGeometry(roofShape, { depth: h.depth + overhang * 2, bevelEnabled: false }),
    );
    roofGeo.translate(0, 0, -(h.depth * 0.5 + overhang));
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 0.36 + h.wallHeight;
    roof.castShadow = enableShadows;
    hGroup.add(roof);

    // Rooftop solar panel on contemporary villa roof
    const villaSolar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(h.width * 0.42, 0.08, h.depth * 0.46)),
      modernSolarPanelMat,
    );
    villaSolar.position.set(h.width * 0.24, 0.36 + h.wallHeight + h.roofHeight * 0.44, 0);
    villaSolar.rotation.z = -0.45;
    hGroup.add(villaSolar);

    const porchRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.14, 1.35)), sleekAluminumMat);
    porchRoof.position.set(0, 2.85, -h.depth * 0.5 - 0.62);
    hGroup.add(porchRoof);

    const colGeo = trackGeo(new THREE.BoxGeometry(0.12, 2.5, 0.12));
    for (const sx of [-1.15, 1.15]) {
      const col = new THREE.Mesh(colGeo, trimMat);
      col.position.set(sx, 1.6, -h.depth * 0.5 - 1.12);
      hGroup.add(col);
    }

    const winGeo = trackGeo(new THREE.BoxGeometry(1.5, 1.85, 0.14));
    for (const wx of [-h.width * 0.27, h.width * 0.27]) {
      const wf = new THREE.Mesh(winGeo, modernCurtainGlassMat);
      wf.position.set(wx, 1.75, -h.depth * 0.5 - 0.02);
      const wb = new THREE.Mesh(winGeo, modernCurtainGlassMat);
      wb.position.set(wx, 1.75, h.depth * 0.5 + 0.02);
      hGroup.add(wf, wb);
    }

    group.add(hGroup);
  };

  layout.houses.forEach(buildHouse);

  // 8. 3D Parked Showcase Vehicles (Sedans, SUVs, Sports, Classic Convertibles, Off-Road 4x4, Trucks, Panoramic Buses)
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x171a1e, roughness: 0.86 }));
  const whitewallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.65 }));
  const parkedRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d8e2, roughness: 0.22, metalness: 0.88 }));
  const parkedChromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.14, metalness: 0.94 }));
  const parkedLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b522c, roughness: 0.74 }));
  const cabGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x1a2d3d, roughness: 0.08, metalness: 0.55, clearcoat: 0.9 }),
  );
  const parkedTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.65, metalness: 0.3 }));
  const parkedHeadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe8a3, emissiveIntensity: 0.45 }),
  );
  const parkedTailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, emissive: 0xef4444, emissiveIntensity: 0.38 }),
  );
  const truckBoxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3e6ea, roughness: 0.56 }));

  const busSignCanvas = document.createElement('canvas');
  busSignCanvas.width = 256;
  busSignCanvas.height = 64;
  const bsCtx = busSignCanvas.getContext('2d');
  if (bsCtx) {
    bsCtx.fillStyle = '#090d16';
    bsCtx.fillRect(0, 0, 256, 64);
    bsCtx.fillStyle = '#fbbf24';
    bsCtx.font = 'bold 24px Inter, system-ui, sans-serif';
    bsCtx.textAlign = 'center';
    bsCtx.textBaseline = 'middle';
    bsCtx.fillText('TRANS NUSANTARA', 128, 33);
  }
  const busSignTex = trackTex(new THREE.CanvasTexture(busSignCanvas));
  busSignTex.colorSpace = THREE.SRGBColorSpace;
  const busSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: busSignTex,
      emissive: 0xfde68a,
      emissiveMap: busSignTex,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }),
  );

  const makeParkedProfileGeo = (
    pts: ReadonlyArray<readonly [number, number]>,
    width: number,
    bevel = 0.04,
  ): THREE.ExtrudeGeometry => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const innerW = Math.max(0.15, width - bevel * 2);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: innerW,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    geo.translate(0, 0, -innerW * 0.5);
    geo.rotateY(Math.PI * 0.5);
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const sedanBodyGeo = makeParkedProfileGeo(
    [
      [-2.05, 0.26],
      [2.05, 0.28],
      [2.0, 0.72],
      [1.1, 0.82],
      [-1.44, 0.86],
      [-2.02, 0.86],
    ],
    1.82,
  );
  const sedanGlassGeo = makeParkedProfileGeo(
    [
      [-1.52, 0.83],
      [1.08, 0.81],
      [0.58, 1.31],
      [-0.64, 1.31],
    ],
    1.6,
    0.025,
  );
  const sedanRoofGeo = makeParkedProfileGeo(
    [
      [-1.42, 0.87],
      [-0.64, 1.29],
      [0.56, 1.29],
      [0.52, 1.35],
      [-0.66, 1.35],
      [-1.5, 0.89],
    ],
    1.46,
    0.02,
  );

  const sportsBodyGeo = makeParkedProfileGeo(
    [
      [-2.2, 0.2],
      [2.16, 0.22],
      [2.1, 0.6],
      [1.05, 0.72],
      [-1.48, 0.82],
      [-2.14, 0.82],
    ],
    1.94,
    0.035,
  );
  const sportsGlassGeo = makeParkedProfileGeo(
    [
      [-1.56, 0.74],
      [1.04, 0.7],
      [0.44, 1.14],
      [-0.78, 1.14],
    ],
    1.58,
    0.02,
  );
  const sportsRoofGeo = makeParkedProfileGeo(
    [
      [-1.48, 0.8],
      [-0.78, 1.13],
      [0.42, 1.13],
      [0.36, 1.19],
      [-0.82, 1.19],
      [-1.56, 0.82],
    ],
    1.4,
    0.02,
  );

  const classicBodyGeo = makeParkedProfileGeo(
    [
      [-2.18, 0.28],
      [2.14, 0.3],
      [2.08, 0.82],
      [0.72, 0.86],
      [0.4, 0.62],
      [-0.86, 0.62],
      [-1.12, 0.84],
      [-2.12, 0.82],
    ],
    1.84,
    0.045,
  );

  const suvBodyGeo = makeParkedProfileGeo(
    [
      [-2.15, 0.3],
      [2.15, 0.32],
      [2.1, 0.96],
      [1.15, 1.06],
      [-2.08, 1.08],
    ],
    1.94,
  );
  const suvGlassGeo = makeParkedProfileGeo(
    [
      [-1.9, 1.05],
      [1.12, 1.05],
      [0.64, 1.64],
      [-1.48, 1.64],
    ],
    1.7,
    0.025,
  );
  const suvRoofGeo = makeParkedProfileGeo(
    [
      [-1.52, 1.62],
      [0.62, 1.62],
      [0.58, 1.69],
      [-1.52, 1.69],
      [-1.92, 1.09],
    ],
    1.56,
    0.02,
  );

  const offroadBodyGeo = makeParkedProfileGeo(
    [
      [-2.14, 0.5],
      [2.16, 0.5],
      [2.1, 1.16],
      [1.06, 1.24],
      [-0.78, 1.24],
      [-1.12, 1.02],
      [-2.08, 1.02],
    ],
    1.98,
    0.04,
  );
  const offroadGlassGeo = makeParkedProfileGeo(
    [
      [-0.72, 1.22],
      [1.02, 1.22],
      [0.74, 1.82],
      [-0.66, 1.82],
    ],
    1.72,
    0.02,
  );

  const busBodyGeo = makeParkedProfileGeo(
    [
      [-3.52, 0.42],
      [3.52, 0.42],
      [3.55, 1.54],
      [3.42, 3.04],
      [-3.45, 3.04],
      [-3.52, 1.54],
    ],
    2.44,
    0.05,
  );
  const busGlassGeo = makeParkedProfileGeo(
    [
      [-3.25, 1.48],
      [3.48, 1.48],
      [3.38, 2.74],
      [-3.25, 2.74],
    ],
    2.32,
    0.02,
  );

  const truckCabGeo = makeParkedProfileGeo(
    [
      [-0.95, 0.38],
      [2.88, 0.42],
      [2.84, 1.22],
      [2.24, 1.32],
      [-0.95, 1.32],
    ],
    2.1,
  );
  const truckGlassGeo = makeParkedProfileGeo(
    [
      [-0.8, 1.3],
      [2.24, 1.3],
      [1.92, 2.04],
      [-0.86, 2.04],
    ],
    1.88,
    0.02,
  );
  const truckRoofGeo = makeParkedProfileGeo(
    [
      [-0.95, 1.32],
      [-0.82, 2.02],
      [1.9, 2.02],
      [1.86, 2.12],
      [-0.95, 2.12],
    ],
    1.94,
    0.02,
  );
  const truckCargoGeo = makeParkedProfileGeo(
    [
      [-3.1, 0.56],
      [0.75, 0.56],
      [0.75, 2.68],
      [-3.04, 2.68],
      [-3.1, 2.52],
    ],
    2.22,
    0.04,
  );

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14));
  const offroadWheelGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12));
  const whitewallGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.25, 14));
  const parkedGrilleGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.2, 0.08));
  const parkedLightGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.1, 0.08));
  const parkedMirrorGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.09, 0.12));

  const buildParkedVehicle = (v: ParkedVehicleSpec) => {
    const vg = new THREE.Group();
    vg.position.set(v.x, v.y, v.z);
    vg.rotation.y = v.rotY;

    const paintMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: v.color,
        roughness: 0.22,
        metalness: 0.54,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      }),
    );

    let wheelRadius = 0.34;
    let wheelCoords: Array<[number, number]> = [
      [-0.88, -1.3],
      [0.88, -1.3],
      [-0.88, 1.3],
      [0.88, 1.3],
    ];

    if (v.kind === 'truck') {
      const cab = new THREE.Mesh(truckCabGeo, paintMat);
      cab.castShadow = enableShadows;
      vg.add(cab, new THREE.Mesh(truckGlassGeo, cabGlassMat), new THREE.Mesh(truckRoofGeo, paintMat));

      const cargo = new THREE.Mesh(truckCargoGeo, truckBoxMat);
      cargo.castShadow = enableShadows;
      vg.add(cargo);

      const grille = new THREE.Mesh(parkedGrilleGeo, parkedTrimMat);
      grille.position.set(0, 0.88, -2.9);
      vg.add(grille);

      for (const sx of [-0.72, 0.72]) {
        const hl = new THREE.Mesh(parkedLightGeo, parkedHeadMat);
        hl.position.set(sx, 0.86, -2.9);
        const tl = new THREE.Mesh(parkedLightGeo, parkedTailMat);
        tl.position.set(sx, 0.72, 3.12);
        const mirror = new THREE.Mesh(parkedMirrorGeo, parkedTrimMat);
        mirror.position.set(sx * 1.54, 1.56, -2.05);
        vg.add(hl, tl, mirror);
      }
      wheelCoords = [
        [-1.02, -2.0],
        [1.02, -2.0],
        [-1.02, 1.6],
        [1.02, 1.6],
      ];
    } else if (v.kind === 'bus') {
      const body = new THREE.Mesh(busBodyGeo, paintMat);
      body.castShadow = enableShadows;
      const glass = new THREE.Mesh(busGlassGeo, cabGlassMat);
      const roofBelt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.48, 0.24, 6.88)), parkedTrimMat);
      roofBelt.position.set(0, 3.02, 0);
      const destSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.34, 0.08)), busSignMat);
      destSign.position.set(0, 2.74, -3.52);
      vg.add(body, glass, roofBelt, destSign);

      for (const az of [-1.4, 1.2]) {
        const acPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.3, 1.52)), truckBoxMat);
        acPod.position.set(0, 3.2, az);
        vg.add(acPod);
      }
      for (const sx of [-0.9, 0.9]) {
        const hl = new THREE.Mesh(parkedLightGeo, parkedHeadMat);
        hl.position.set(sx, 0.82, -3.56);
        const tl = new THREE.Mesh(parkedLightGeo, parkedTailMat);
        tl.position.set(sx, 1.0, 3.55);
        const mirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.32, 0.14)), parkedTrimMat);
        mirror.position.set(sx * 1.46, 2.05, -3.32);
        vg.add(hl, tl, mirror);
      }
      wheelRadius = 0.42;
      wheelCoords = [
        [-1.12, -2.15],
        [1.12, -2.15],
        [-1.12, 1.85],
        [1.12, 1.85],
      ];
    } else if (v.kind === 'sports') {
      const body = new THREE.Mesh(sportsBodyGeo, paintMat);
      body.castShadow = enableShadows;
      const glass = new THREE.Mesh(sportsGlassGeo, cabGlassMat);
      const roof = new THREE.Mesh(sportsRoofGeo, paintMat);
      const splitter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.07, 0.44)), parkedTrimMat);
      splitter.position.set(0, 0.2, -2.1);
      const wingBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.06, 0.3)), parkedTrimMat);
      wingBlade.position.set(0, 1.04, 1.98);
      for (const px of [-0.55, 0.55]) {
        const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.2)), parkedTrimMat);
        pylon.position.set(px, 0.91, 1.96);
        vg.add(pylon);
      }
      vg.add(body, glass, roof, splitter, wingBlade);

      for (const sx of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(parkedLightGeo, parkedHeadMat);
        hl.position.set(sx, 0.56, -2.18);
        const tl = new THREE.Mesh(parkedLightGeo, parkedTailMat);
        tl.position.set(sx, 0.68, 2.2);
        vg.add(hl, tl);
      }
      wheelCoords = [
        [-0.92, -1.36],
        [0.92, -1.36],
        [-0.92, 1.34],
        [0.92, 1.34],
      ];
    } else if (v.kind === 'classic') {
      const body = new THREE.Mesh(classicBodyGeo, paintMat);
      body.castShadow = enableShadows;
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.34, 1.15)), parkedLeatherMat);
      seat.position.set(0, 0.58, 0.16);
      const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.44, 0.06)), cabGlassMat);
      windshield.rotation.x = -0.35;
      windshield.position.set(0, 1.0, -0.58);
      const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.025, 6, 14)), parkedChromeMat);
      wheel.position.set(-0.38, 0.88, -0.34);
      const bumperF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.14, 0.18)), parkedChromeMat);
      bumperF.position.set(0, 0.38, -2.18);
      const bumperR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.14, 0.18)), parkedChromeMat);
      bumperR.position.set(0, 0.38, 2.2);
      vg.add(body, seat, windshield, wheel, bumperF, bumperR);

      for (const sx of [-0.64, 0.64]) {
        const hl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10)), parkedHeadMat);
        hl.rotation.x = Math.PI * 0.5;
        hl.position.set(sx, 0.68, -2.15);
        const tl = new THREE.Mesh(parkedLightGeo, parkedTailMat);
        tl.position.set(sx, 0.68, 2.18);
        vg.add(hl, tl);
      }
    } else if (v.kind === 'offroad') {
      const body = new THREE.Mesh(offroadBodyGeo, paintMat);
      body.castShadow = enableShadows;
      const glass = new THREE.Mesh(offroadGlassGeo, cabGlassMat);
      const cageTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.08, 1.65)), parkedTrimMat);
      cageTop.position.set(0, 1.85, -0.15);
      const lightBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.12, 0.14)), parkedHeadMat);
      lightBar.position.set(0, 1.94, -0.82);
      const spareTire = new THREE.Mesh(offroadWheelGeo, tireMat);
      spareTire.rotation.x = Math.PI * 0.5;
      spareTire.position.set(0, 1.02, 2.18);
      vg.add(body, glass, cageTop, lightBar, spareTire);

      for (const sx of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(parkedLightGeo, parkedHeadMat);
        hl.position.set(sx, 0.96, -2.18);
        const tl = new THREE.Mesh(parkedLightGeo, parkedTailMat);
        tl.position.set(sx, 0.94, 2.16);
        vg.add(hl, tl);
      }
      wheelRadius = 0.45;
      wheelCoords = [
        [-0.98, -1.36],
        [0.98, -1.36],
        [-0.98, 1.36],
        [0.98, 1.36],
      ];
    } else {
      const isSuv = v.kind === 'suv';
      const body = new THREE.Mesh(isSuv ? suvBodyGeo : sedanBodyGeo, paintMat);
      body.castShadow = enableShadows;
      const glass = new THREE.Mesh(isSuv ? suvGlassGeo : sedanGlassGeo, cabGlassMat);
      const roof = new THREE.Mesh(isSuv ? suvRoofGeo : sedanRoofGeo, paintMat);
      vg.add(body, glass, roof);

      const frontZ = isSuv ? -2.16 : -2.06;
      const rearZ = isSuv ? 2.16 : 2.06;
      const lightY = isSuv ? 0.84 : 0.68;
      const grille = new THREE.Mesh(parkedGrilleGeo, parkedTrimMat);
      grille.position.set(0, lightY - 0.1, frontZ);
      vg.add(grille);

      for (const sx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(parkedLightGeo, parkedHeadMat);
        hl.position.set(sx, lightY, frontZ);
        const tl = new THREE.Mesh(parkedLightGeo, parkedTailMat);
        tl.position.set(sx, lightY + 0.04, rearZ);
        const mirror = new THREE.Mesh(parkedMirrorGeo, paintMat);
        mirror.position.set(sx * 1.62, lightY + 0.34, -0.78);
        vg.add(hl, tl, mirror);
      }
    }

    for (const [wx, wz] of wheelCoords) {
      const w = new THREE.Mesh(v.kind === 'offroad' || v.kind === 'bus' ? offroadWheelGeo : wheelGeo, tireMat);
      w.rotation.z = Math.PI * 0.5;
      w.position.set(wx, wheelRadius, wz);
      if (v.kind === 'classic') {
        const ww = new THREE.Mesh(whitewallGeo, whitewallMat);
        ww.rotation.z = Math.PI * 0.5;
        ww.position.set(wx, wheelRadius, wz);
        vg.add(ww);
      }
      const rim = new THREE.Mesh(rimGeo, v.kind === 'classic' ? parkedChromeMat : parkedRimMat);
      rim.rotation.z = Math.PI * 0.5;
      rim.position.set(wx, wheelRadius, wz);
      vg.add(w, rim);
    }

    group.add(vg);
  };

  layout.parkedVehicles.forEach(buildParkedVehicle);

  // 9. Industrial Shipping Containers
  const contGeo = trackGeo(new THREE.BoxGeometry(2.45, 2.55, 5.95));
  for (const c of layout.containers) {
    const cMat = trackMat(
      new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.68, metalness: 0.32 }),
    );
    const mesh = new THREE.Mesh(contGeo, cMat);
    mesh.position.set(c.x, c.y + 1.28, c.z);
    mesh.rotation.y = c.rotY;
    mesh.castShadow = enableShadows;
    mesh.receiveShadow = enableShadows;
    group.add(mesh);
  }

  // 10. Fountains (flowing ripple water surface + animated vertical jet plume)
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9c4b9, roughness: 0.78 }));
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x52b6dc,
      map: textures.fountainRippleMap,
      bumpMap: textures.waterBumpMap,
      bumpScale: 0.08,
      roughness: 0.1,
      metalness: 0.25,
    }),
  );
  const fountainJetMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdff7ff,
      transparent: true,
      opacity: 0.68,
    }),
  );
  const fountainJets: Array<{ plume: THREE.Mesh; crown: THREE.Mesh; phase: number }> = [];
  for (let fi = 0; fi < layout.fountains.length; fi++) {
    const f = layout.fountains[fi];
    const fg = new THREE.Group();
    fg.position.set(f.x, f.y, f.z);
    const rim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(f.radius, f.radius + 0.25, 0.72, 24)),
      stoneMat,
    );
    rim.position.y = 0.36;
    rim.castShadow = enableShadows;
    const water = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(f.radius - 0.32, 24)), fountainWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.75;
    animatedWaterMeshes.push(water);
    const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.8, 1.6, 16)), stoneMat);
    ped.position.y = 0.9;
    const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 0.55, 0.45, 16)), stoneMat);
    bowl.position.y = 1.8;
    const plume = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.28, 1.45, 10)),
      fountainJetMat,
    );
    plume.position.y = 2.65;
    const crown = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.38, 0.08, 8, 16)),
      fountainJetMat,
    );
    crown.rotation.x = Math.PI * 0.5;
    crown.position.y = 3.25;
    fountainJets.push({ plume, crown, phase: fi * 1.15 });
    fg.add(rim, water, ped, bowl, plume, crown);
    group.add(fg);
  }

  // 11. Instanced Deciduous & Palm Trees
  const decTrees = layout.trees.filter((t) => t.kind === 'deciduous');
  const palmTrees = layout.trees.filter((t) => t.kind === 'palm');

  if (decTrees.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.9, 8));
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.92 }));
    const crownLowGeo = trackGeo(new THREE.DodecahedronGeometry(1.45, 1));
    const crownTopGeo = trackGeo(new THREE.DodecahedronGeometry(1.05, 1));
    const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }));

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, decTrees.length);
    const crownLowInst = new THREE.InstancedMesh(crownLowGeo, foliageMat, decTrees.length);
    const crownTopInst = new THREE.InstancedMesh(crownTopGeo, foliageMat, decTrees.length);
    trunkInst.castShadow = enableShadows;
    crownLowInst.castShadow = enableShadows;
    crownTopInst.castShadow = enableShadows;

    const tc = new THREE.Color();
    decTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 0.95 * t.scale, t.z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 2.55 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale * 0.95, t.scale);
      dummy.updateMatrix();
      crownLowInst.setMatrixAt(i, dummy.matrix);
      tc.setHex(t.tint);
      crownLowInst.setColorAt(i, tc);

      dummy.position.set(t.x + 0.12, t.y + 3.65 * t.scale, t.z - 0.08);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      crownTopInst.setMatrixAt(i, dummy.matrix);
      tc.setHex(t.tint).offsetHSL(0.01, 0.04, 0.05);
      crownTopInst.setColorAt(i, tc);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownLowInst.instanceMatrix.needsUpdate = true;
    crownTopInst.instanceMatrix.needsUpdate = true;
    if (crownLowInst.instanceColor) crownLowInst.instanceColor.needsUpdate = true;
    if (crownTopInst.instanceColor) crownTopInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    crownLowInst.computeBoundingSphere();
    crownTopInst.computeBoundingSphere();
    group.add(trunkInst, crownLowInst, crownTopInst);
  }

  if (palmTrees.length > 0) {
    const pTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 4.4, 7));
    const pTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x735940, roughness: 0.9 }));
    const pFrondGeo = trackGeo(new THREE.ConeGeometry(1.5, 0.7, 6));
    const pFrondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x458e4c, roughness: 0.8 }));

    const pTrunkInst = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, palmTrees.length);
    const pFrondInst = new THREE.InstancedMesh(pFrondGeo, pFrondMat, palmTrees.length);
    pTrunkInst.castShadow = enableShadows;
    pFrondInst.castShadow = enableShadows;

    palmTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 2.2 * t.scale, t.z);
      dummy.rotation.set(0.05, i * 0.9, 0.04);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x + 0.14, t.y + 4.4 * t.scale, t.z + 0.12);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(t.scale * 1.15, t.scale, t.scale * 1.15);
      dummy.updateMatrix();
      pFrondInst.setMatrixAt(i, dummy.matrix);
    });
    pTrunkInst.instanceMatrix.needsUpdate = true;
    pFrondInst.instanceMatrix.needsUpdate = true;
    pTrunkInst.computeBoundingSphere();
    pFrondInst.computeBoundingSphere();
    group.add(pTrunkInst, pFrondInst);
  }

  // 12. Instanced Streetlamps (with Time-of-Day reactive bulb material)
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 4.6, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.1));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.2, 8, 8));
  const lampPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.34, metalness: 0.78 }),
  );
  const lampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffce73,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    }),
  );

  const poleInst = new THREE.InstancedMesh(poleGeo, lampPoleMat, layout.lamps.length);
  const armInst = new THREE.InstancedMesh(armGeo, lampPoleMat, layout.lamps.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, layout.lamps.length);
  poleInst.castShadow = enableShadows;

  layout.lamps.forEach((l, i) => {
    dummy.position.set(l.x, l.y + 2.3, l.z);
    dummy.rotation.set(0, l.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const fwdX = Math.sin(l.rotY) * 0.48;
    const fwdZ = Math.cos(l.rotY) * 0.48;
    dummy.position.set(l.x + fwdX, l.y + 4.55, l.z + fwdZ);
    dummy.updateMatrix();
    armInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(l.x + fwdX * 1.85, l.y + 4.42, l.z + fwdZ * 1.85);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  group.add(poleInst, armInst, bulbInst);

  // 13. Instanced Benches
  const seatGeo = trackGeo(new THREE.BoxGeometry(2.0, 0.1, 0.56));
  const backGeo = trackGeo(new THREE.BoxGeometry(2.0, 0.42, 0.08));
  const benchWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7d5336, roughness: 0.8 }));
  const seatInst = new THREE.InstancedMesh(seatGeo, benchWoodMat, layout.benches.length);
  const backInst = new THREE.InstancedMesh(backGeo, benchWoodMat, layout.benches.length);

  layout.benches.forEach((b, i) => {
    dummy.position.set(b.x, b.y + 0.44, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    seatInst.setMatrixAt(i, dummy.matrix);

    const bxOff = -Math.sin(b.rotY) * 0.24;
    const bzOff = -Math.cos(b.rotY) * 0.24;
    dummy.position.set(b.x + bxOff, b.y + 0.7, b.z + bzOff);
    dummy.updateMatrix();
    backInst.setMatrixAt(i, dummy.matrix);
  });
  seatInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  seatInst.computeBoundingSphere();
  backInst.computeBoundingSphere();
  group.add(seatInst, backInst);

  // 14. 3D Traffic Signs (High-Res Cached CanvasTextures + Overhead Directional Highway Gantries) & Traffic Signal Gantries
  const signPostGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.7, 8));
  const signPostMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.72 }));
  const signBackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 }));
  const signFacePlaneGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.92));
  const signBackPlaneGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.86, 0.04));
  const gantryPostGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 5.2, 10));
  const gantryBeamGeo = trackGeo(new THREE.BoxGeometry(11.6, 0.24, 0.26));
  const gantrySignGeo = trackGeo(new THREE.PlaneGeometry(7.6, 1.65));
  const gantryBackGeo = trackGeo(new THREE.BoxGeometry(7.75, 1.75, 0.16));

  const trafficSignMatCache = new Map<string, THREE.MeshBasicMaterial>();
  const getTrafficSignMaterial = (s: TrafficSignSpec): THREE.MeshBasicMaterial => {
    const key = `${s.kind}|${s.speedLimit ?? ''}|${s.label ?? ''}|${s.sublabel ?? ''}`;
    const cached = trafficSignMatCache.get(key);
    if (cached) return cached;

    const isHighway = s.kind === 'highway_dir';
    const canvas = document.createElement('canvas');
    canvas.width = isHighway ? 768 : 256;
    canvas.height = isHighway ? 224 : 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (s.kind === 'stop') {
        // Red Octagon STOP Sign
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 10;
        ctx.beginPath();
        const r = 108;
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4 + Math.PI / 8;
          const px = 128 + Math.cos(ang) * r;
          const py = 128 + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 58px Inter, system-ui, sans-serif';
        ctx.fillText('STOP', 128, 114, 176);
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#fee2e2';
        ctx.fillText('BERHENTI', 128, 162, 150);
      } else if (s.kind === 'crosswalk') {
        // Yellow Diamond Pedestrian Zebra Crossing Sign
        ctx.save();
        ctx.translate(128, 128);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-78, -78, 156, 156);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 10;
        ctx.strokeRect(-70, -70, 140, 140);
        ctx.restore();

        // Pedestrian silhouette & zebra stripes
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(128, 78, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(118, 94, 20, 38);
        ctx.fillRect(102, 102, 16, 10);
        ctx.fillRect(138, 102, 16, 10);
        ctx.fillRect(112, 130, 12, 34);
        ctx.fillRect(132, 130, 12, 34);
        for (const zx of [82, 106, 130, 154]) {
          ctx.fillRect(zx, 170, 16, 10);
        }
        ctx.font = 'bold 18px Inter, system-ui, sans-serif';
        ctx.fillText('ZEBRA CROSS', 128, 196, 120);
      } else if (s.kind === 'speed') {
        const limit = s.speedLimit ?? 40;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(128, 128, 112, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 22;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 84px Inter, system-ui, sans-serif';
        ctx.fillText(String(limit), 128, 112, 160);
        ctx.font = 'bold 26px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText('KM/J', 128, 174, 120);
      } else if (s.kind === 'school_zone') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(18, 18, 220, 220);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 10;
        ctx.strokeRect(26, 26, 204, 204);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(36, 38, 184, 42);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px Inter, system-ui, sans-serif';
        ctx.fillText('ZONA SEKOLAH', 128, 60, 170);
        ctx.fillStyle = '#111827';
        ctx.font = '900 32px Inter, system-ui, sans-serif';
        ctx.fillText(s.label || 'SD·SMP·SMA', 128, 118, 184);
        ctx.font = 'bold 22px Inter, system-ui, sans-serif';
        ctx.fillText(s.sublabel || 'MAKS 30 KM/J', 128, 162, 184);
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 18px Inter, system-ui, sans-serif';
        ctx.fillText('HATI-HATI PELAJAR', 128, 202, 184);
      } else if (s.kind === 'military_zone') {
        ctx.fillStyle = '#1c2419';
        ctx.fillRect(14, 14, 228, 228);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 8;
        ctx.strokeRect(20, 20, 216, 216);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(28, 30, 200, 44);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px Inter, system-ui, sans-serif';
        ctx.fillText('ZONA MILITER', 128, 53, 184);
        ctx.fillStyle = '#fde047';
        ctx.font = '900 28px Inter, system-ui, sans-serif';
        ctx.fillText(s.label || 'AREA TERBATAS', 128, 114, 194);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        ctx.fillText(s.sublabel || 'GARUDA DEFENSE', 128, 158, 194);
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 18px Inter, system-ui, sans-serif';
        ctx.fillText('KURANGI KECEPATAN', 128, 202, 194);
      } else {
        // Overhead Directional Highway Sign
        ctx.fillStyle = '#065f46';
        ctx.fillRect(0, 0, 768, 224);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 748, 204);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(28, 24, 220, 42);
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 24px Inter, system-ui, sans-serif';
        ctx.fillText('PETUNJUK ARAH', 138, 46, 200);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 46px Inter, system-ui, sans-serif';
        ctx.fillText(s.label || '↑ KOTA & PELABUHAN', 384, 110, 710);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 28px Inter, system-ui, sans-serif';
        ctx.fillText(s.sublabel || '← KAMPUS · MILITER · BANDARA →', 384, 168, 710);
      }
    }

    const tex = trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: s.kind === 'stop' || s.kind === 'crosswalk' || s.kind === 'speed',
        alphaTest: 0.2,
      }),
    );
    trafficSignMatCache.set(key, mat);
    return mat;
  };

  for (const s of layout.trafficSigns) {
    const sg = new THREE.Group();
    sg.position.set(s.x, s.y, s.z);
    sg.rotation.y = s.rotY;
    const faceMat = getTrafficSignMaterial(s);

    if (s.kind === 'highway_dir') {
      for (const px of [-5.55, 5.55]) {
        const post = new THREE.Mesh(gantryPostGeo, signPostMat);
        post.position.set(px, 2.6, 0);
        sg.add(post);
      }
      const beam = new THREE.Mesh(gantryBeamGeo, signPostMat);
      beam.position.set(0, 5.1, 0);
      const back = new THREE.Mesh(gantryBackGeo, signBackMat);
      back.position.set(0, 5.1, 0);
      const frontPlate = new THREE.Mesh(gantrySignGeo, faceMat);
      frontPlate.position.set(0, 5.1, 0.09);
      const rearPlate = new THREE.Mesh(gantrySignGeo, faceMat);
      rearPlate.position.set(0, 5.1, -0.09);
      rearPlate.rotation.y = Math.PI;
      sg.add(beam, back, frontPlate, rearPlate);
    } else {
      const post = new THREE.Mesh(signPostGeo, signPostMat);
      post.position.y = 1.35;
      const back = new THREE.Mesh(signBackPlaneGeo, signBackMat);
      back.position.set(0, 2.42, 0.03);
      const frontPlate = new THREE.Mesh(signFacePlaneGeo, faceMat);
      frontPlate.position.set(0, 2.42, 0.056);
      const rearPlate = new THREE.Mesh(signFacePlaneGeo, faceMat);
      rearPlate.position.set(0, 2.42, 0.004);
      rearPlate.rotation.y = Math.PI;
      sg.add(post, back, frontPlate, rearPlate);
    }
    group.add(sg);
  }

  const signalOffsets: Array<[number, number, number]> = [
    [-6.2, -6.2, 0],
    [6.2, 6.2, Math.PI],
    [-6.2, -48.2, 0],
    [48.2, 6.2, Math.PI],
    [77.8, -6.2, -Math.PI * 0.5],
    // City 2 (Emerald Bay) traffic lights
    [277.8, -6.2, 0],
    [290.2, 6.2, Math.PI],
    [319.8, -6.2, 0],
    // City 3 (Aero Highland) traffic lights
    [-6.2, -268.2, 0],
    [6.2, -255.8, Math.PI],
    [-6.2, -310.2, 0],
    // City 4 (Golden Horizon) traffic lights
    [-6.2, 255.8, 0],
    [6.2, 268.2, Math.PI],
    [-6.2, 297.8, 0],
    [48.2, 268.2, Math.PI],
  ];
  const sigMastGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 8));
  const sigArmGeo = trackGeo(new THREE.BoxGeometry(3.6, 0.12, 0.12));
  const sigHeadGeo = trackGeo(new THREE.BoxGeometry(0.45, 1.05, 0.38));
  const sigLightGreen = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2ec46a, emissive: 0x22a858, emissiveIntensity: 1.2 }),
  );
  const sigLightGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));

  for (const [sx, sz, rotY] of signalOffsets) {
    const sg = new THREE.Group();
    sg.position.set(sx, layout.sidewalkHeight, sz);
    sg.rotation.y = rotY;
    const mast = new THREE.Mesh(sigMastGeo, lampPoleMat);
    mast.position.y = 2.6;
    const arm = new THREE.Mesh(sigArmGeo, lampPoleMat);
    arm.position.set(1.75, 5.05, 0);
    const head = new THREE.Mesh(sigHeadGeo, lampPoleMat);
    head.position.set(2.9, 4.75, 0);
    const greenLens = new THREE.Mesh(sigLightGeo, sigLightGreen);
    greenLens.position.set(2.9, 4.42, 0.18);
    sg.add(mast, arm, head, greenLens);
    group.add(sg);
  }

  // 15. Functional Hinged Exterior Entrance Doors (1:1 with real enterable interiors)
  const exteriorDoors = new Map<string, ExteriorDoorRig>();
  for (const ent of layout.entrances) {
    const doorRig = buildExteriorEntranceDoor(ent, enableShadows);
    exteriorDoors.set(ent.id, doorRig);
    group.add(doorRig.group);
  }

  // 15B. Street-to-Underground B1-B3 Garage Entry/Exit Portal Gantries & Apron Driveways
  const gpSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 }));
  const gpRampMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
  const gpBollardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.4 }),
  );
  const gpBoomRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.35 }),
  );
  const gpBeaconGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.4 }),
  );
  const gpPillarGeo = trackGeo(new THREE.BoxGeometry(0.32, 3.35, 0.36));
  const gpHeaderGeo = trackGeo(new THREE.BoxGeometry(5.6, 0.92, 0.38));
  const gpBoomGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.12, 0.1));
  const gpBollardGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 8));
  const gpApronGeo = trackGeo(new THREE.BoxGeometry(4.6, 0.08, 4.4));
  const gpFaceGeo = trackGeo(new THREE.PlaneGeometry(5.2, 0.82));

  for (const gp of layout.garagePortals) {
    const portalGroup = new THREE.Group();
    const midX = (gp.gateX + gp.apronX) * 0.5;
    const midZ = (gp.gateZ + gp.apronZ) * 0.5;
    portalGroup.position.set(gp.gateX, gp.gateY, gp.gateZ);
    portalGroup.rotation.y = gp.yaw;

    // Apron pavement approach from street into portal
    const apronDist = Math.hypot(gp.apronX - gp.gateX, gp.apronZ - gp.gateZ);
    const apronPad = new THREE.Mesh(gpApronGeo, gpRampMat);
    apronPad.position.set(0, 0.02, apronDist * 0.5);
    apronPad.receiveShadow = enableShadows;
    portalGroup.add(apronPad);

    // Side pillars + overhead arch + raised boom arm + bollards
    for (const sx of [-2.45, 2.45]) {
      const pil = new THREE.Mesh(gpPillarGeo, gpSteelMat);
      pil.position.set(sx, 1.675, 0);
      pil.castShadow = enableShadows;
      const bol = new THREE.Mesh(gpBollardGeo, gpBollardMat);
      bol.position.set(sx, 0.425, apronDist * 0.55);
      portalGroup.add(pil, bol);
    }
    const header = new THREE.Mesh(gpHeaderGeo, gpSteelMat);
    header.position.set(0, 3.35, 0);
    header.castShadow = enableShadows;
    const boom = new THREE.Mesh(gpBoomGeo, gpBoomRedMat);
    boom.position.set(-0.4, 2.15, 0.22);
    boom.rotation.z = 0.52; // Raised boom arm ready for vehicles
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 8)), gpBeaconGreenMat);
    beacon.position.set(2.45, 3.55, 0.18);
    portalGroup.add(header, boom, beacon);

    // Illuminated P · PARKIR B1-B3 Header Canvas
    const gpCanvas = document.createElement('canvas');
    gpCanvas.width = 640;
    gpCanvas.height = 112;
    const gpCtx = gpCanvas.getContext('2d');
    if (gpCtx) {
      gpCtx.fillStyle = '#0f172a';
      gpCtx.fillRect(0, 0, 640, 112);
      gpCtx.fillStyle = '#2563eb';
      gpCtx.fillRect(10, 10, 92, 92);
      gpCtx.fillStyle = '#ffffff';
      gpCtx.font = '900 66px Inter, system-ui, sans-serif';
      gpCtx.textAlign = 'center';
      gpCtx.textBaseline = 'middle';
      gpCtx.fillText('P', 56, 58);

      gpCtx.textAlign = 'left';
      gpCtx.fillStyle = '#fde047';
      gpCtx.font = '900 30px Inter, system-ui, sans-serif';
      gpCtx.fillText('PARKIR BAWAH TANAH B1–B3', 118, 40, 500);
      gpCtx.fillStyle = '#e2e8f0';
      gpCtx.font = 'bold 21px Inter, system-ui, sans-serif';
      gpCtx.fillText(`${gp.name} · MASUK MOBIL / JALAN [E]`, 118, 78, 500);
    }
    const gpTex = trackTex(new THREE.CanvasTexture(gpCanvas));
    gpTex.colorSpace = THREE.SRGBColorSpace;
    const gpSignMat = trackMat(new THREE.MeshBasicMaterial({ map: gpTex }));
    const signFront = new THREE.Mesh(gpFaceGeo, gpSignMat);
    signFront.position.set(0, 3.35, 0.205);
    const signBack = new THREE.Mesh(gpFaceGeo, gpSignMat);
    signBack.position.set(0, 3.35, -0.205);
    signBack.rotation.y = Math.PI;
    portalGroup.add(signFront, signBack);

    // Dark recessed tunnel vestibule backing behind gantry
    const tunnelBacking = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 2.9, 0.35)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 })),
    );
    tunnelBacking.position.set(0, 1.45, -0.35);
    portalGroup.add(tunnelBacking);
    void midX;
    void midZ;
    group.add(portalGroup);
  }

  // 16. Accessible 3D Rooftop Decks, Glass Safety Railings, Helipads & Rooftop Props
  const roofPaverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.rooftopTileMap,
      roughness: 0.76,
      metalness: 0.06,
    }),
  );
  const railGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.36,
    }),
  );
  const railSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.75 }),
  );
  const helipadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.helipadMap,
      roughness: 0.55,
      metalness: 0.12,
    }),
  );
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
    }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.82 }),
  );
  const roofShrubMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.84 }),
  );
  const roofAccessDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.45,
    }),
  );

  const ladderGapByBuilding: Record<string, { side: 'n' | 's' | 'e' | 'w'; center: number; halfWidth: number }> = {
    civic_office_east: { side: 'e', center: -27.0, halfWidth: 0.75 },
    freedom_mall: { side: 'w', center: -25.0, halfWidth: 0.75 },
    city_reward_center: { side: 's', center: 13.5, halfWidth: 0.75 },
    ind_warehouse: { side: 'w', center: -17.5, halfWidth: 0.75 },
    resort_2_2: { side: 's', center: 26.8, halfWidth: 0.75 },
  };

  for (const roof of layout.rooftops) {
    const rw = roof.maxX - roof.minX;
    const rd = roof.maxZ - roof.minZ;
    const rcx = (roof.minX + roof.maxX) * 0.5;
    const rcz = (roof.minZ + roof.maxZ) * 0.5;
    const isBorobudurRoof = roof.buildingId === 'candi_borobudur';

    if (!isBorobudurRoof) {
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, 0.16, rd)), roofPaverMat);
      slab.position.set(rcx, roof.y - 0.08, rcz);
      slab.receiveShadow = enableShadows;
      group.add(slab);
    }

    // Perimeter glass + steel safety railings (leaving gap where exterior ladder enters)
    const gap = ladderGapByBuilding[roof.buildingId];
    const addRailSegment = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.35) return;
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const yaw = Math.atan2(x2 - x1, z2 - z1);
      const rg = new THREE.Group();
      rg.position.set(mx, roof.y, mz);
      rg.rotation.y = yaw;

      const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.07, len)), railSteelMat);
      topBar.position.y = 1.12;
      const midGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.92, len - 0.08)), railGlassMat);
      midGlass.position.y = 0.58;
      rg.add(topBar, midGlass);

      const postCount = Math.max(2, Math.round(len / 2.2) + 1);
      const postGeo = trackGeo(new THREE.BoxGeometry(0.07, 1.12, 0.07));
      for (let p = 0; p < postCount; p++) {
        const t = postCount === 1 ? 0.5 : p / (postCount - 1);
        const post = new THREE.Mesh(postGeo, railSteelMat);
        post.position.set(0, 0.56, -len * 0.5 + t * len);
        rg.add(post);
      }
      group.add(rg);
    };

    const drawSideRail = (side: 'n' | 's' | 'e' | 'w') => {
      const isNS = side === 'n' || side === 's';
      const fixedCoord =
        side === 'n'
          ? roof.minZ + 0.12
          : side === 's'
            ? roof.maxZ - 0.12
            : side === 'w'
              ? roof.minX + 0.12
              : roof.maxX - 0.12;
      const start = isNS ? roof.minX + 0.12 : roof.minZ + 0.12;
      const end = isNS ? roof.maxX - 0.12 : roof.maxZ - 0.12;

      if (gap && gap.side === side) {
        const gStart = gap.center - gap.halfWidth;
        const gEnd = gap.center + gap.halfWidth;
        if (isNS) {
          addRailSegment(start, fixedCoord, gStart, fixedCoord);
          addRailSegment(gEnd, fixedCoord, end, fixedCoord);
        } else {
          addRailSegment(fixedCoord, start, fixedCoord, gStart);
          addRailSegment(fixedCoord, gEnd, fixedCoord, end);
        }
      } else {
        if (isNS) addRailSegment(start, fixedCoord, end, fixedCoord);
        else addRailSegment(fixedCoord, start, fixedCoord, end);
      }
    };
    if (!isBorobudurRoof) {
      drawSideRail('n');
      drawSideRail('s');
      drawSideRail('w');
      drawSideRail('e');
    }

    if (roof.hasHelipad) {
      const helipadCoords: Record<string, [number, number, number]> = {
        burj_nusantara: [21.0, -63.0, 3.6],
        taipei_101: [151.6, 124.2, 3.3],
        petronas_twin_towers: [191.0, 123.0, 3.2],
        freedom_tower: [-26.2, -25.4, 3.5],
        ind_warehouse: [69.8, -17.5, 3.0],
        c2_emerald_tower: [299.2, -24.5, 3.2],
        c3_aero_observatory: [-26.5, -286.5, 3.2],
        c4_golden_spire: [-26.5, 279.5, 3.2],
      };
      const [hx, hz, padRadius] = helipadCoords[roof.buildingId] ?? [rcx, rcz, 3.0];
      const helipad = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(padRadius, padRadius + 0.15, 0.08, 28)),
        helipadMat,
      );
      helipad.position.set(hx, roof.y + 0.04, hz);
      helipad.receiveShadow = enableShadows;
      group.add(helipad);

      const beaconGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));
      for (let bIdx = 0; bIdx < 8; bIdx++) {
        const ang = (bIdx / 8) * Math.PI * 2;
        const bMesh = new THREE.Mesh(beaconGeo, beaconMat);
        bMesh.position.set(hx + Math.cos(ang) * (padRadius + 0.18), roof.y + 0.12, hz + Math.sin(ang) * (padRadius + 0.18));
        group.add(bMesh);
      }
    }

    // Rooftop Props (stairhouses, pergolas, planters, trees, benches, telescopes, HVAC)
    for (const p of roof.props) {
      const pg = new THREE.Group();
      pg.position.set(p.x, roof.y, p.z);
      pg.rotation.y = p.rotY ?? 0;

      if (p.kind === 'stairhouse') {
        const box = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width, p.height, p.depth)),
          trackMat(new THREE.MeshStandardMaterial({ color: p.color ?? 0x334155, roughness: 0.7 })),
        );
        box.position.y = p.height * 0.5;
        box.castShadow = enableShadows;
        box.receiveShadow = enableShadows;
        const roofCap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width + 0.25, 0.22, p.depth + 0.25)),
          railSteelMat,
        );
        roofCap.position.y = p.height + 0.11;
        const doorLeaf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.15, 2.15, 0.12)),
          roofAccessDoorMat,
        );
        doorLeaf.position.set(0, 1.08, p.depth * 0.5 + 0.04);
        const signBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.45, 0.22, 0.14)),
          beaconMat,
        );
        signBar.position.set(0, 2.38, p.depth * 0.5 + 0.08);
        pg.add(box, roofCap, doorLeaf, signBar);
      } else if (p.kind === 'pergola') {
        const pergolaWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: p.color ?? 0x78350f, roughness: 0.78 }));
        const colGeo = trackGeo(new THREE.BoxGeometry(0.16, p.height, 0.16));
        for (const cx of [-p.width * 0.45, p.width * 0.45]) {
          for (const cz of [-p.depth * 0.45, p.depth * 0.45]) {
            const col = new THREE.Mesh(colGeo, pergolaWoodMat);
            col.position.set(cx, p.height * 0.5, cz);
            col.castShadow = enableShadows;
            pg.add(col);
          }
        }
        for (let b = -3; b <= 3; b++) {
          const beam = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(p.width + 0.2, 0.12, 0.14)),
            pergolaWoodMat,
          );
          beam.position.set(0, p.height, (b / 3) * (p.depth * 0.44));
          pg.add(beam);
        }
      } else if (p.kind === 'planter') {
        const box = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width, p.height, p.depth)),
          stoneMat,
        );
        box.position.y = p.height * 0.5;
        box.castShadow = enableShadows;
        const shrub = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width - 0.22, 0.36, p.depth - 0.22)),
          roofShrubMat,
        );
        shrub.position.y = p.height + 0.15;
        pg.add(box, shrub);
      } else if (p.kind === 'bench') {
        const seat = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width, 0.1, p.depth * 0.78)),
          benchWoodMat,
        );
        seat.position.y = 0.46;
        const back = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width, 0.42, 0.08)),
          benchWoodMat,
        );
        back.position.set(0, 0.72, -p.depth * 0.32);
        const legs = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width * 0.85, 0.42, p.depth * 0.65)),
          railSteelMat,
        );
        legs.position.y = 0.21;
        pg.add(seat, back, legs);
      } else if (p.kind === 'hvac') {
        const unit = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(p.width, p.height, p.depth)),
          roofHvacMat,
        );
        unit.position.y = p.height * 0.5;
        unit.castShadow = enableShadows;
        const fanRing = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(Math.min(p.width, p.depth) * 0.34, Math.min(p.width, p.depth) * 0.34, 0.08, 12)),
          railSteelMat,
        );
        fanRing.position.y = p.height + 0.04;
        pg.add(unit, fanRing);
      } else if (p.kind === 'telescope') {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.06, 0.12, 1.15, 8)),
          railSteelMat,
        );
        post.position.y = 0.58;
        const barrel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.62, 10)),
          brassMat,
        );
        barrel.rotation.x = Math.PI * 0.42;
        barrel.position.set(0, 1.24, 0.08);
        pg.add(post, barrel);
      } else if (p.kind === 'tree') {
        const pot = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.58, 0.46, 0.68, 10)),
          stoneMat,
        );
        pot.position.y = 0.34;
        const trunk = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.9 })),
        );
        trunk.position.y = 1.25;
        const crown = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.95, 1)),
          roofShrubMat,
        );
        crown.position.y = 2.45;
        crown.castShadow = enableShadows;
        pg.add(pot, trunk, crown);
      }
      group.add(pg);
    }
  }

  // 17. Exterior Climbable 3D Steel Ladders (flush against building walls with rungs & safety hoops)
  const ladderSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.55 }),
  );
  const ladderPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.4,
    }),
  );

  for (const l of layout.ladders) {
    const lg = new THREE.Group();
    const height = l.topY - l.bottomY;
    lg.position.set(l.x + l.normalX * 0.28, l.bottomY, l.z + l.normalZ * 0.28);
    lg.rotation.y = l.climbYaw + Math.PI;

    const railH = height + 1.05;
    const railGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, railH, 8));
    for (const rx of [-0.26, 0.26]) {
      const rail = new THREE.Mesh(railGeo, ladderSteelMat);
      rail.position.set(rx, railH * 0.5, 0);
      rail.castShadow = enableShadows;
      lg.add(rail);
    }

    const rungGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6));
    const rungCount = Math.floor(height / 0.36);
    for (let r = 1; r <= rungCount; r++) {
      const ry = r * 0.36;
      const rung = new THREE.Mesh(rungGeo, ladderSteelMat);
      rung.rotation.z = Math.PI * 0.5;
      rung.position.set(0, ry, 0);
      lg.add(rung);
    }

    // Wall mounting brackets & safety cage rings on taller ladders
    const bracketGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.3));
    for (let by = 1.6; by <= height; by += 2.4) {
      for (const bx of [-0.26, 0.26]) {
        const br = new THREE.Mesh(bracketGeo, railSteelMat);
        br.position.set(bx, by, 0.14);
        lg.add(br);
      }
      if (by > 4.0) {
        const hoop = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.42, 0.024, 6, 12, Math.PI * 1.25)),
          railSteelMat,
        );
        hoop.rotation.x = Math.PI * 0.5;
        hoop.rotation.z = -Math.PI * 0.125;
        hoop.position.set(0, by, -0.18);
        lg.add(hoop);
      }
    }

    // Ground boarding marker pad so climbable ladders stand out visually
    const marker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.04, 0.85)), ladderPadMat);
    marker.position.set(0, 0.02, -0.45);
    lg.add(marker);

    group.add(lg);
  }

  // 18. Nusantara Cultural Landmarks Across All 8 Cities
  const nusaAndesiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, metalness: 0.08 }),
  );
  const nusaBasaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, metalness: 0.08 }),
  );
  const nusaMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.36, metalness: 0.12 }),
  );
  const nusaGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.78,
    }),
  );
  const nusaTeakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b3a1d, roughness: 0.78, metalness: 0.05 }),
  );
  const nusaDarkIjukMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92, metalness: 0.04 }),
  );
  const nusaTerracottaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78, metalness: 0.06 }),
  );
  const nusaCrimsonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.68, metalness: 0.1 }),
  );
  const nusaSandstoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5d5bd, roughness: 0.82, metalness: 0.04 }),
  );
  const nusaSailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.75, side: THREE.DoubleSide }),
  );
  const nusaRedFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6, side: THREE.DoubleSide }),
  );
  const nusaClockGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
  );
  const nusaWarmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.3,
    }),
  );

  // Reusable sculpted Minang / Toraja sweeping buffalo-horn (gonjong) roof extrude helper
  const makeCurvedGonjongGeo = (spanX: number, archH: number, widthZ: number) => {
    const sh = new THREE.Shape();
    const halfX = spanX * 0.5;
    sh.moveTo(-halfX, archH);
    sh.quadraticCurveTo(0, archH * 0.12, halfX, archH);
    sh.lineTo(halfX * 0.88, archH * 0.62);
    // Control point at -archH * 0.62 ensures the quadratic midpoint sits strictly at y = 0 (zero air gap!)
    sh.quadraticCurveTo(0, -archH * 0.62, -halfX * 0.88, archH * 0.62);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: widthZ,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
      curveSegments: 14,
    });
    geo.translate(0, 0, -widthZ * 0.5);
    return trackGeo(geo);
  };

  for (const m of layout.monuments) {
    const mg = new THREE.Group();
    const monY = m.y ?? 0.14;
    mg.position.set(m.x, monY, m.z);
    mg.rotation.y = m.rotY ?? 0;
    mg.scale.setScalar(m.scale ?? 1.0);

    if (m.kind === 'monas_nusantara') {
      // 1. Monumen Tugu Nusantara (Monas): stepped ceremonial podium, flared Cawan goblet, tapered obelisk shaft & glowing gold Lidah Api
      const plinthOuter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(10.8, 0.56, 10.8)),
        nusaTerracottaMat,
      );
      plinthOuter.position.y = 0.28;
      plinthOuter.receiveShadow = enableShadows;

      const plinthInner = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.2, 0.85, 8.2)),
        nusaMarbleMat,
      );
      plinthInner.position.y = 0.98;
      plinthInner.castShadow = enableShadows;
      plinthInner.receiveShadow = enableShadows;

      // Flared goblet (Cawan)
      const cawan = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.6, 2.25, 3.1, 4)),
        nusaMarbleMat,
      );
      cawan.rotation.y = Math.PI * 0.25;
      cawan.position.y = 2.95;
      cawan.castShadow = enableShadows;

      const cawanRim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.7, 0.34, 6.7)),
        nusaGoldMat,
      );
      cawanRim.position.y = 4.55;

      // Tapered white obelisk shaft
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.92, 1.62, 18.5, 4)),
        nusaMarbleMat,
      );
      shaft.rotation.y = Math.PI * 0.25;
      shaft.position.y = 13.75;
      shaft.castShadow = enableShadows;

      // Pelataran Puncak balcony
      const peakBalcony = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.75, 0.85, 2.75)),
        nusaMarbleMat,
      );
      peakBalcony.position.y = 23.3;
      const peakRim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.95, 0.24, 2.95)),
        nusaGoldMat,
      );
      peakRim.position.y = 23.8;

      // Sculpted Golden Flame (Lidah Api)
      const flameGroup = new THREE.Group();
      flameGroup.position.y = 24.0;
      const flameBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.7, 1.05, 1.1, 8)),
        nusaGoldMat,
      );
      flameBase.position.y = 0.55;
      const flameCore = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.95, 3.8, 7)),
        nusaGoldMat,
      );
      flameCore.position.y = 2.9;
      const flameHalo = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.2, 0.085, 6, 16)),
        nusaWarmGlowMat,
      );
      flameHalo.rotation.x = Math.PI * 0.5;
      flameHalo.position.y = 2.1;
      flameGroup.add(flameBase, flameCore, flameHalo);
      landmarkSpinners.push({ obj: flameGroup, speed: 0.45 });

      mg.add(plinthOuter, plinthInner, cawan, cawanRim, shaft, peakBalcony, peakRim, flameGroup);
    } else if (m.kind === 'candi_agung') {
      // 2. Candi Agung Nusantara: 3-tier volcanic andesite temple pyramid, 4 stairways, Kala-Makara shrine portal & Prambanan-style Ratna spire
      const tier1 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(13.2, 0.85, 13.2)),
        nusaBasaltMat,
      );
      tier1.position.y = 0.42;
      tier1.receiveShadow = enableShadows;

      const tier2 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(9.6, 1.9, 9.6)),
        nusaAndesiteMat,
      );
      tier2.position.y = 1.8;
      tier2.castShadow = enableShadows;
      tier2.receiveShadow = enableShadows;

      const tier3 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.4, 2.5, 6.4)),
        nusaBasaltMat,
      );
      tier3.position.y = 4.0;
      tier3.castShadow = enableShadows;

      // 4 cardinal entrance staircases + gate frames
      const stairGeo = trackGeo(new THREE.BoxGeometry(2.3, 1.45, 2.2));
      const stupaBaseGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.58, 0.9, 8));
      const stupaBellGeo = trackGeo(new THREE.ConeGeometry(0.45, 1.25, 8));
      const corners: Array<[number, number]> = [
        [-4.0, -4.0],
        [4.0, -4.0],
        [-4.0, 4.0],
        [4.0, 4.0],
      ];
      for (const [cx, cz] of corners) {
        const sb = new THREE.Mesh(stupaBaseGeo, nusaBasaltMat);
        sb.position.set(cx, 3.2, cz);
        const st = new THREE.Mesh(stupaBellGeo, nusaAndesiteMat);
        st.position.set(cx, 4.25, cz);
        mg.add(sb, st);
      }

      const cardinals: Array<[number, number, number]> = [
        [0, 5.6, 0],
        [0, -5.6, Math.PI],
        [5.6, 0, Math.PI * 0.5],
        [-5.6, 0, -Math.PI * 0.5],
      ];
      for (const [sx, sz, sRot] of cardinals) {
        const stair = new THREE.Mesh(stairGeo, nusaAndesiteMat);
        stair.position.set(sx, 1.0, sz);
        stair.rotation.y = sRot;
        mg.add(stair);
      }

      // Warm sanctuary portal alcove glow facing front (+Z)
      const portalFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.4, 2.3, 0.7)),
        nusaAndesiteMat,
      );
      portalFrame.position.set(0, 3.9, 3.35);
      const portalGlow = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.3, 1.65)),
        nusaWarmGlowMat,
      );
      portalGlow.position.set(0, 3.85, 3.72);

      // Stepped Prambanan-style tower tiers with crisp carved stone cornice belts
      const spireLevels: Array<[number, number, number]> = [
        [4.8, 2.0, 6.25],
        [3.6, 1.9, 8.2],
        [2.5, 1.8, 10.05],
        [1.55, 1.65, 11.75],
      ];
      for (const [sw, sh, sy] of spireLevels) {
        const sp = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(sw, sh, sw)),
          nusaAndesiteMat,
        );
        sp.position.y = sy;
        sp.castShadow = enableShadows;
        const cornice = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(sw + 0.34, 0.22, sw + 0.34)),
          nusaBasaltMat,
        );
        cornice.position.y = sy + sh * 0.5 - 0.08;
        mg.add(sp, cornice);
      }

      const ratnaCrown = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.82, 2.5, 8)),
        nusaGoldMat,
      );
      ratnaCrown.position.y = 13.85;
      ratnaCrown.castShadow = enableShadows;

      mg.add(tier1, tier2, tier3, portalFrame, portalGlow, ratnaCrown);
    } else if (m.kind === 'pura_garuda') {
      // 3. Pura Candi Bentar & Meru Garuda: Turquoise reflection pond, split Candi Bentar twin gate, 7-tier Pura Meru & golden Garuda emblem
      const pondRim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(12.8, 0.44, 12.8)),
        nusaTerracottaMat,
      );
      pondRim.position.y = 0.22;
      pondRim.receiveShadow = enableShadows;

      const pondWater = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(11.6, 11.6)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            emissive: 0x075985,
            emissiveIntensity: 0.34,
            roughness: 0.22,
            metalness: 0.16,
          }),
        ),
      );
      pondWater.rotation.x = -Math.PI * 0.5;
      pondWater.position.y = 0.455;

      const causeway = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, 0.52, 12.4)),
        nusaSandstoneMat,
      );
      causeway.position.y = 0.26;

      // Twin Candi Bentar Split Gateways at front (z = +4.4)
      for (const side of [-1, 1]) {
        for (let step = 0; step < 5; step++) {
          const w = 1.65 - step * 0.22;
          const h = 1.25 - step * 0.1;
          const block = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(w, h, 1.5 - step * 0.16)),
            step % 2 === 0 ? nusaTerracottaMat : nusaSandstoneMat,
          );
          block.position.set(side * (2.25 + step * 0.08), 0.9 + step * 0.95, 4.35);
          block.castShadow = enableShadows;
          mg.add(block);
        }
      }

      // Main Pura Meru Pavilion Base (z = -2.0)
      const meruPlinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.8, 1.6, 6.4)),
        nusaTerracottaMat,
      );
      meruPlinth.position.set(0, 1.2, -2.0);
      meruPlinth.castShadow = enableShadows;

      const meruSanctuary = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.2, 2.4, 4.0)),
        nusaSandstoneMat,
      );
      meruSanctuary.position.set(0, 3.2, -2.0);
      meruSanctuary.castShadow = enableShadows;

      // Golden Garuda Wing Crest above sanctuary doorway
      const garudaWingGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.68, 0.22));
      const garudaCrest = new THREE.Mesh(garudaWingGeo, nusaGoldMat);
      garudaCrest.position.set(0, 4.05, 0.14);
      const garudaHead = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
        nusaGoldMat,
      );
      garudaHead.position.set(0, 4.35, 0.22);

      // 7 Stacked Black Ijuk Meru Pagoda Roofs
      for (let tier = 0; tier < 7; tier++) {
        const radius = 3.2 - tier * 0.36;
        const roof = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius * 0.56, radius, 0.85, 4)),
          nusaDarkIjukMat,
        );
        roof.rotation.y = Math.PI * 0.25;
        roof.position.set(0, 4.85 + tier * 1.05, -2.0);
        roof.castShadow = enableShadows;
        mg.add(roof);
      }

      const meruFinial = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.26, 1.55, 8)),
        nusaGoldMat,
      );
      meruFinial.position.set(0, 12.6, -2.0);

      mg.add(
        pondRim,
        pondWater,
        causeway,
        meruPlinth,
        meruSanctuary,
        garudaCrest,
        garudaHead,
        meruFinial,
      );
    } else if (m.kind === 'rumah_gadang') {
      // 4. Istana Rumah Gadang & Jam Gadang Minangkabau
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(14.0, 0.52, 10.6)),
        nusaAndesiteMat,
      );
      plinth.position.y = 0.26;
      plinth.receiveShadow = enableShadows;

      // Left-Center: Istana Rumah Gadang
      const stiltBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.2, 1.05, 4.2)),
        nusaTeakMat,
      );
      stiltBase.position.set(-2.2, 1.02, -0.4);
      stiltBase.castShadow = enableShadows;

      const hallBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.6, 2.45, 4.5)),
        nusaCrimsonMat,
      );
      hallBody.position.set(-2.2, 2.75, -0.4);
      hallBody.castShadow = enableShadows;

      // Golden horizontal Minangkabau carvings band + front porch stairs
      const goldTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.75, 0.28, 4.65)),
        nusaGoldMat,
      );
      goldTrim.position.set(-2.2, 3.85, -0.4);

      const frontStair = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.2, 1.15, 1.6)),
        nusaTeakMat,
      );
      frontStair.position.set(-2.2, 1.05, 2.5);

      // 3 Sweeping Buffalo-Horn Gonjong Roofs seated flush onto golden cornice
      const mainGonjongGeo = makeCurvedGonjongGeo(10.8, 3.2, 4.8);
      const mainGonjong = new THREE.Mesh(mainGonjongGeo, nusaDarkIjukMat);
      mainGonjong.position.set(-2.2, 3.92, -0.4);
      mainGonjong.castShadow = enableShadows;

      const innerGonjongGeo = makeCurvedGonjongGeo(6.4, 2.7, 3.2);
      const innerGonjong = new THREE.Mesh(innerGonjongGeo, nusaTerracottaMat);
      innerGonjong.position.set(-2.2, 4.55, -0.4);
      innerGonjong.castShadow = enableShadows;

      const frontPorchGonjong = new THREE.Mesh(
        makeCurvedGonjongGeo(3.6, 1.65, 2.2),
        nusaDarkIjukMat,
      );
      frontPorchGonjong.rotation.y = Math.PI * 0.5;
      frontPorchGonjong.position.set(-2.2, 3.65, 1.9);

      // Right Side: Iconic Jam Gadang Clock Tower (at x = +4.5)
      const clockPlinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, 1.4, 3.2)),
        nusaAndesiteMat,
      );
      clockPlinth.position.set(4.5, 1.2, 0.2);

      const clockShaft = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.35, 6.8, 2.35)),
        nusaMarbleMat,
      );
      clockShaft.position.set(4.5, 5.2, 0.2);
      clockShaft.castShadow = enableShadows;

      const clockBezelGeo = trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 0.1, 18));
      const clockDialGeo = trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.14, 18));
      const clockHandGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.42, 0.06));
      for (const [dx, dz, rotX, rotZ, isXFace] of [
        [0, 1.2, Math.PI * 0.5, 0, false],
        [0, -1.2, Math.PI * 0.5, 0, false],
        [1.2, 0, 0, Math.PI * 0.5, true],
        [-1.2, 0, 0, Math.PI * 0.5, true],
      ] as Array<[number, number, number, number, boolean]>) {
        const bezel = new THREE.Mesh(clockBezelGeo, nusaDarkIjukMat);
        bezel.position.set(4.5 + dx, 7.2, 0.2 + dz);
        bezel.rotation.set(rotX, 0, rotZ);
        const dial = new THREE.Mesh(clockDialGeo, nusaClockGlowMat);
        dial.position.set(4.5 + dx, 7.2, 0.2 + dz);
        dial.rotation.set(rotX, 0, rotZ);
        const hourHand = new THREE.Mesh(clockHandGeo, nusaDarkIjukMat);
        hourHand.position.set(
          4.5 + dx + (isXFace ? Math.sign(dx) * 0.08 : 0),
          7.36,
          0.2 + dz + (isXFace ? 0 : Math.sign(dz) * 0.08),
        );
        const minHand = new THREE.Mesh(clockHandGeo, nusaTerracottaMat);
        minHand.rotation.z = isXFace ? 0 : Math.PI * 0.35;
        minHand.rotation.x = isXFace ? Math.PI * 0.35 : 0;
        minHand.position.set(
          4.5 + dx + (isXFace ? Math.sign(dx) * 0.09 : 0.12),
          7.22,
          0.2 + dz + (isXFace ? 0.12 : Math.sign(dz) * 0.09),
        );
        mg.add(bezel, dial, hourHand, minHand);
      }

      const jamCornice = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.65, 0.3, 2.65)),
        nusaGoldMat,
      );
      jamCornice.position.set(4.5, 8.65, 0.2);

      const jamGonjong = new THREE.Mesh(
        makeCurvedGonjongGeo(3.6, 1.85, 2.8),
        nusaDarkIjukMat,
      );
      jamGonjong.position.set(4.5, 8.75, 0.2);
      jamGonjong.castShadow = enableShadows;

      mg.add(
        plinth,
        stiltBase,
        hallBody,
        goldTrim,
        frontStair,
        mainGonjong,
        innerGonjong,
        frontPorchGonjong,
        clockPlinth,
        clockShaft,
        jamCornice,
        jamGonjong,
      );
    } else if (m.kind === 'pendopo_joglo') {
      // 5. Pendopo Joglo Nusantara: stepped stone terrace, 4 carved teak Soko Guru columns, steep Brunjungan Joglo pyramid roof
      const stoneBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.6, 0.42, 5.2)),
        nusaAndesiteMat,
      );
      stoneBase.position.y = 0.21;
      stoneBase.receiveShadow = enableShadows;

      const floorTile = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.1, 0.12, 4.7)),
        nusaTerracottaMat,
      );
      floorTile.position.y = 0.46;

      // 4 Soko Guru inner pillars + 4 corner verandah columns
      const pillarGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.55, 0.22));
      for (const px of [-1.15, 1.15]) {
        for (const pz of [-1.0, 1.0]) {
          const p = new THREE.Mesh(pillarGeo, nusaTeakMat);
          p.position.set(px, 1.75, pz);
          p.castShadow = enableShadows;
          mg.add(p);
        }
      }
      const outerColGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.3, 8));
      for (const px of [-2.25, 2.25]) {
        for (const pz of [-2.05, 2.05]) {
          const c = new THREE.Mesh(outerColGeo, nusaTeakMat);
          c.position.set(px, 1.62, pz);
          c.castShadow = enableShadows;
          mg.add(c);
        }
      }

      // Warm central Joglo lantern glow
      const lantern = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.26, 8, 8)),
        nusaWarmGlowMat,
      );
      lantern.position.y = 2.6;

      // Wide flared lower eaves + steep pyramidal upper Brunjungan Joglo crown
      const lowerRoof = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.9, 3.65, 1.25, 4)),
        nusaTerracottaMat,
      );
      lowerRoof.rotation.y = Math.PI * 0.25;
      lowerRoof.position.y = 3.2;
      lowerRoof.castShadow = enableShadows;

      const upperRoof = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 1.65, 2.2, 4)),
        nusaTeakMat,
      );
      upperRoof.rotation.y = Math.PI * 0.25;
      upperRoof.position.y = 4.75;
      upperRoof.castShadow = enableShadows;

      const crown = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
        nusaGoldMat,
      );
      crown.position.y = 6.0;

      mg.add(stoneBase, floorTile, lantern, lowerRoof, upperRoof, crown);
    } else if (m.kind === 'kapal_pinisi') {
      // 6. Kapal Pinisi Nusantara: Wooden Bugis schooner moored in harbor with twin masts, 5 billowing sails & Merah Putih pennant
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-6.2, 1.35);
      hullShape.lineTo(-4.8, -0.45);
      hullShape.lineTo(4.6, -0.45);
      hullShape.lineTo(6.4, 1.45);
      hullShape.lineTo(4.2, 1.15);
      hullShape.lineTo(-4.5, 1.15);
      hullShape.closePath();
      const hullGeo = trackGeo(
        new THREE.ExtrudeGeometry(hullShape, {
          depth: 2.8,
          bevelEnabled: true,
          bevelThickness: 0.28,
          bevelSize: 0.2,
          bevelSegments: 2,
        }),
      );
      hullGeo.translate(0, 0, -1.4);
      hullGeo.rotateY(Math.PI * 0.5);
      const hullMesh = new THREE.Mesh(hullGeo, nusaTeakMat);
      hullMesh.castShadow = enableShadows;

      const deckPlank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.6, 0.18, 9.2)),
        nusaSandstoneMat,
      );
      deckPlank.position.set(0, 1.18, 0);

      const poopCabin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.1, 0.95, 2.5)),
        nusaCrimsonMat,
      );
      poopCabin.position.set(0, 1.65, 2.8);

      // Forward bowsprit + twin masts
      const bowsprit = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.11, 3.2, 8)),
        nusaTeakMat,
      );
      bowsprit.rotation.x = -Math.PI * 0.36;
      bowsprit.position.set(0, 1.9, -6.2);

      const mainMast = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.15, 8.6, 8)),
        nusaTeakMat,
      );
      mainMast.position.set(0, 5.2, -1.5);
      const aftMast = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 7.2, 8)),
        nusaTeakMat,
      );
      aftMast.position.set(0, 4.5, 2.1);

      // Main & Aft Gaff Sails + Fore Jib Sails
      const mainSail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 4.6, 3.1)),
        nusaSailMat,
      );
      mainSail.position.set(0.15, 5.2, 0.2);
      mainSail.rotation.y = 0.08;

      const aftSail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 3.8, 2.5)),
        nusaSailMat,
      );
      aftSail.position.set(-0.14, 4.7, 3.5);
      aftSail.rotation.y = -0.07;

      const jibShape = new THREE.Shape();
      jibShape.moveTo(0, 0);
      jibShape.lineTo(3.5, 0.5);
      jibShape.lineTo(0.2, 4.4);
      jibShape.closePath();
      const jibGeo = trackGeo(new THREE.ShapeGeometry(jibShape));
      jibGeo.rotateY(Math.PI * 0.5);
      const foreJib = new THREE.Mesh(jibGeo, nusaSailMat);
      foreJib.position.set(0, 2.2, -1.7);

      const merahFlag = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.1, 0.38)),
        nusaRedFlagMat,
      );
      merahFlag.position.set(0, 9.3, -1.0);
      merahFlag.rotation.y = Math.PI * 0.5;

      mg.add(
        hullMesh,
        deckPlank,
        poopCabin,
        bowsprit,
        mainMast,
        aftMast,
        mainSail,
        aftSail,
        foreJib,
        merahFlag,
      );
      sailboats.push({ group: mg, baseY: monY, phase: 1.7 });
    } else if (m.kind === 'rumah_tongkonan') {
      // 7. Rumah Tongkonan Nusantara: Elevated Toraja wooden stilts, painted geometric facade, tall front tulak somba pole & sweeping boat-prow roof
      const stonePad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.6, 0.42, 7.2)),
        nusaAndesiteMat,
      );
      stonePad.position.y = 0.21;
      stonePad.receiveShadow = enableShadows;

      const stiltGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.16, 1.5, 8));
      for (const sx of [-1.2, 0, 1.2]) {
        for (const sz of [-1.7, 0, 1.7]) {
          const st = new THREE.Mesh(stiltGeo, nusaTeakMat);
          st.position.set(sx, 1.1, sz);
          mg.add(st);
        }
      }

      // Tall Front Tulak Somba supporting peak
      const tulakSomba = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 5.2, 8)),
        nusaTeakMat,
      );
      tulakSomba.position.set(0, 3.0, 2.95);

      const cabin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.8, 1.9, 4.4)),
        nusaCrimsonMat,
      );
      cabin.position.y = 2.75;
      cabin.castShadow = enableShadows;

      const trimBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.92, 0.32, 4.52)),
        nusaGoldMat,
      );
      trimBand.position.y = 3.55;

      const boatRoof = new THREE.Mesh(
        makeCurvedGonjongGeo(7.6, 2.95, 3.3),
        nusaDarkIjukMat,
      );
      boatRoof.rotation.y = Math.PI * 0.5;
      boatRoof.position.y = 3.65;
      boatRoof.castShadow = enableShadows;

      mg.add(stonePad, tulakSomba, cabin, trimBand, boatRoof);
    } else if (m.kind === 'tugu_siger') {
      // 8. Tugu Siger Agung Nusantara: Two-tier coastal stone podium, twin white/gold support piers & gleaming 9-point golden Lampung Siger crown
      const baseOuter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.5, 0.48, 4.3)),
        nusaAndesiteMat,
      );
      baseOuter.position.y = 0.24;
      baseOuter.receiveShadow = enableShadows;

      const baseInner = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.2, 1.05, 3.1)),
        nusaCrimsonMat,
      );
      baseInner.position.y = 0.98;
      baseInner.castShadow = enableShadows;

      for (const px of [-1.2, 1.2]) {
        const pier = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.75, 2.15, 1.15)),
          nusaMarbleMat,
        );
        pier.position.set(px, 2.55, 0);
        pier.castShadow = enableShadows;
        mg.add(pier);
      }

      // Sculpted 9-pointed Golden Siger Crown
      const sigerShape = new THREE.Shape();
      sigerShape.moveTo(-2.6, 0.9);
      sigerShape.lineTo(-1.9, 2.5);
      sigerShape.lineTo(-1.35, 1.45);
      sigerShape.lineTo(-0.85, 2.7);
      sigerShape.lineTo(-0.42, 1.65);
      sigerShape.lineTo(0, 3.2);
      sigerShape.lineTo(0.42, 1.65);
      sigerShape.lineTo(0.85, 2.7);
      sigerShape.lineTo(1.35, 1.45);
      sigerShape.lineTo(1.9, 2.5);
      sigerShape.lineTo(2.6, 0.9);
      sigerShape.quadraticCurveTo(0, 0.15, -2.6, 0.9);
      sigerShape.closePath();
      const sigerGeo = trackGeo(
        new THREE.ExtrudeGeometry(sigerShape, {
          depth: 0.68,
          bevelEnabled: true,
          bevelThickness: 0.08,
          bevelSize: 0.08,
          bevelSegments: 2,
        }),
      );
      sigerGeo.translate(0, 0, -0.34);
      const sigerCrown = new THREE.Mesh(sigerGeo, nusaGoldMat);
      sigerCrown.position.y = 3.15;
      sigerCrown.castShadow = enableShadows;

      const jewel = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
        nusaCrimsonMat,
      );
      jewel.position.set(0, 4.45, 0.42);

      mg.add(baseOuter, baseInner, sigerCrown, jewel);
    }

    group.add(mg);
  }

  // 19. Pulau Cendekia & Pertahanan Landmarks: Military Hangar, Helipad, Radar Dish, Watchtowers & School Sports Court
  {
    const baseGroundY = NEW_CIVIC_MILITARY_ISLAND.groundY;
    const milSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f4e37, roughness: 0.62, metalness: 0.35 }));
    const milDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 }));
    const courtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.78 }));
    const courtBorderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 }));

    // Military Hangar (-347, 171)
    const mHangar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.0, 5.0, 13.8, 14, 1, false, 0, Math.PI)),
      milSteelMat,
    );
    mHangar.rotation.z = Math.PI * 0.5;
    mHangar.position.set(-347.0, baseGroundY + 1.8, 171.0);
    const mHangarWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 2.0, 9.8)), milDarkMat);
    mHangarWall.position.set(-347.0, baseGroundY + 1.0, 171.0);
    group.add(mHangar, mHangarWall);

    // Military Helipad Apron (-347, 181) with crisp painted H marking
    const mPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 0.08, 20)), milDarkMat);
    mPad.position.set(-347.0, baseGroundY + 0.04, 181.0);
    const mHeliMark = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.9, 24)), helipadMat);
    mHeliMark.rotation.x = -Math.PI * 0.5;
    mHeliMark.position.set(-347.0, baseGroundY + 0.085, 181.0);
    const mRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(3.9, 4.25, 24)), runwayStripeMat);
    mRing.rotation.x = -Math.PI * 0.5;
    mRing.position.set(-347.0, baseGroundY + 0.09, 181.0);
    group.add(mPad, mHeliMark, mRing);

    // West Military Motorpool & Tactical Airstrip Tarmac Apron (x: -389..-370, z: 161..218)
    const motorpoolSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.0, 0.06, 56.0)), milDarkMat);
    motorpoolSlab.position.set(-379.5, baseGroundY + 0.02, 189.5);
    motorpoolSlab.receiveShadow = enableShadows;
    group.add(motorpoolSlab);
    for (const bz of [164.5, 174.0, 202.0, 212.5]) {
      const bayStripe = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 0.16)), runwayStripeMat);
      bayStripe.rotation.x = -Math.PI * 0.5;
      bayStripe.position.set(-375.5, baseGroundY + 0.056, bz - 2.6);
      group.add(bayStripe);
    }

    // Military Guardhouse (-334.2, 197.2)
    const guardHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 3.2, 3.0)), milSteelMat);
    guardHouse.position.set(-334.2, baseGroundY + 1.6, 197.2);
    const guardRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.35, 3.6)), milDarkMat);
    guardRoof.position.set(-334.2, baseGroundY + 3.3, 197.2);
    group.add(guardHouse, guardRoof);

    // Twin Military Watchtowers (-356, 163) & (-335, 216.5)
    for (const [wx, wz] of [[-356.0, 163.0], [-335.0, 216.5]]) {
      const legs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 7.6, 2.4)), milDarkMat);
      legs.position.set(wx, baseGroundY + 3.8, wz);
      const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 2.2, 3.1)), milSteelMat);
      cab.position.set(wx, baseGroundY + 8.6, wz);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.5, 1.4, 4)), milDarkMat);
      cap.rotation.y = Math.PI * 0.25;
      cap.position.set(wx, baseGroundY + 10.4, wz);
      group.add(legs, cab, cap);
    }

    // Spinning Tactical Radar Dish Tower (-355, 215)
    const radarBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.6, 7.5, 10)), milDarkMat);
    radarBase.position.set(-355.0, baseGroundY + 3.75, 215.0);
    const radarSpinGroup = new THREE.Group();
    radarSpinGroup.position.set(-355.0, baseGroundY + 8.3, 215.0);
    const dish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.3, 0.36)), sleekAluminumMat);
    const dishBeac = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.26, 8, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.5 })),
    );
    dishBeac.position.y = 0.9;
    radarSpinGroup.add(dish, dishBeac);
    group.add(radarBase, radarSpinGroup);
    landmarkSpinners.push({ obj: radarSpinGroup, speed: 1.45 });

    // Campus Sports Basketball Court (-308, 179.5) with twin hoops
    const courtOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.06, 7.6)), courtBorderMat);
    courtOuter.position.set(-308.0, baseGroundY + 0.03, 179.5);
    const courtInner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 0.08, 6.2)), courtMat);
    courtInner.position.set(-308.0, baseGroundY + 0.045, 179.5);
    group.add(courtOuter, courtInner);
    for (const [hx, dir] of [[-314.6, 1], [-301.4, -1]] as const) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 3.2, 8)), sleekAluminumMat);
      pole.position.set(hx, baseGroundY + 1.6, 179.5);
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.95, 1.4)), runwayStripeMat);
      board.position.set(hx + dir * 0.35, baseGroundY + 2.95, 179.5);
      group.add(pole, board);
    }
  }

  return {
    group,
    skyDome,
    animatedWaterMeshes,
    bayWater,
    skyUniforms,
    lampBulbMat,
    windowGlowMat,
    buildingWindowMats,
    roadMat,
    exteriorDoors,
    updateEnvironment: (elapsedTime: number, playerX?: number, playerZ?: number) => {
      bayShaderUniforms.uTime.value = elapsedTime;
      textures.waterBumpMap.offset.x = (elapsedTime * 0.045) % 1;
      textures.waterBumpMap.offset.y = -(elapsedTime * 0.075) % 1;
      channelFoamTex.offset.y = -(elapsedTime * 0.32) % 1;
      channelFoamTex.offset.x = Math.sin(elapsedTime * 0.4) * 0.08;
      shoreFoamTex.offset.y = (elapsedTime * 0.12) % 1;

      const hasPlayer = playerX !== undefined && playerZ !== undefined;
      const marineCullSq = 250 * 250;
      const inRange = (wx: number, wz: number, maxSq = marineCullSq) => {
        if (!hasPlayer) return true;
        const dx = wx - (playerX as number);
        const dz = wz - (playerZ as number);
        return dx * dx + dz * dz <= maxSq;
      };

      for (let i = 0; i < shoreWaveBands.length; i++) {
        const sw = shoreWaveBands[i];
        const surge = Math.sin(elapsedTime * 1.45 + sw.phase);
        sw.mesh.position.x = sw.baseX - sw.dir * surge * 2.2;
        sw.mat.opacity = 0.22 + (0.5 + 0.5 * surge) * 0.36;
      }
      for (let i = 0; i < animatedWaterMeshes.length; i++) {
        animatedWaterMeshes[i].rotation.z = elapsedTime * 0.32 + i * 0.8;
      }
      for (let i = 0; i < fountainJets.length; i++) {
        const fj = fountainJets[i];
        const p = Math.sin(elapsedTime * 4.8 + fj.phase);
        fj.plume.scale.set(1 + p * 0.12, 0.92 + p * 0.14, 1 + p * 0.12);
        fj.crown.scale.setScalar(0.88 + (0.5 + 0.5 * p) * 0.36);
        fj.crown.position.y = 3.18 + p * 0.16;
      }

      for (let r = 0; r < atcRadars.length; r++) {
        atcRadars[r].rotation.y = elapsedTime * 1.4 + r * 0.8;
      }
      for (let i = 0; i < sailboats.length; i++) {
        const s = sailboats[i];
        if (!inRange(s.group.position.x, s.group.position.z, 340 * 340)) continue;
        s.group.position.y = s.baseY + Math.sin(elapsedTime * 1.35 + s.phase) * 0.14;
        s.group.rotation.z = Math.sin(elapsedTime * 1.1 + s.phase) * 0.045;
      }
      for (let i = 0; i < landmarkSpinners.length; i++) {
        const sp = landmarkSpinners[i];
        sp.obj.rotation.y = elapsedTime * sp.speed + i * 0.9;
        if (sp.bobBaseY !== undefined && sp.bobAmp !== undefined) {
          sp.obj.position.y = sp.bobBaseY + Math.sin(elapsedTime * 2.1 + i) * sp.bobAmp;
        }
      }
      for (let i = 0; i < underwaterFishSchools.length; i++) {
        const school = underwaterFishSchools[i];
        const active = inRange(school.pivot.position.x, school.pivot.position.z);
        school.pivot.visible = active;
        if (!active) continue;
        school.pivot.rotation.y = elapsedTime * school.speed + school.phase;
        school.pivot.position.y += Math.sin(elapsedTime * 1.2 + i) * 0.002;
        for (let f = 0; f < school.fishFins.length; f++) {
          school.fishFins[f].rotation.y = Math.sin(elapsedTime * 9.5 + f * 1.1) * 0.36;
        }
      }
      for (let i = 0; i < underwaterMantas.length; i++) {
        const m = underwaterMantas[i];
        const active = inRange(m.centerX, m.centerZ);
        m.group.visible = active;
        if (!active) continue;
        const a = elapsedTime * m.speed + m.phase;
        const nx = m.centerX + Math.cos(a) * m.radiusX;
        const nz = m.centerZ + Math.sin(a) * m.radiusZ;
        const vx = -Math.sin(a) * m.radiusX * m.speed;
        const vz = Math.cos(a) * m.radiusZ * m.speed;
        m.group.position.set(nx, m.baseY + Math.sin(elapsedTime * 0.9 + i) * 0.9, nz);
        m.group.rotation.y = Math.atan2(-vx, -vz);
        const flap = Math.sin(elapsedTime * 2.6 + i * 1.4) * 0.28;
        m.wingL.rotation.z = flap;
        m.wingR.rotation.z = -flap;
      }
      for (let i = 0; i < underwaterKelp.length; i++) {
        const k = underwaterKelp[i];
        if (!inRange(k.mesh.position.x, k.mesh.position.z, 210 * 210)) continue;
        k.mesh.rotation.z = Math.sin(elapsedTime * k.speed + k.phase) * 0.16;
        k.mesh.rotation.x = Math.cos(elapsedTime * k.speed * 0.8 + k.phase) * 0.1;
      }
      for (let i = 0; i < underwaterBubbles.length; i++) {
        const b = underwaterBubbles[i];
        if (!inRange(b.mesh.position.x, b.mesh.position.z, 190 * 190)) continue;
        const cycle = (elapsedTime * b.speed + b.phase) % 12.2;
        b.mesh.position.y = b.baseY + cycle;
        b.mesh.position.x += Math.sin(elapsedTime * 3.0 + b.phase) * 0.004;
      }
    },
    dispose: () => {
      exteriorDoors.forEach((rig) => rig.dispose());
      aircraftLib.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
